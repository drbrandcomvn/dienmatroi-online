import "server-only";
import { lookup as dnsLookup, type LookupAddress } from "node:dns";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import zlib from "node:zlib";
import type { Readable } from "node:stream";
import { isPublicIp } from "./ip";

/**
 * Tải một URL công khai, chống SSRF:
 * - chỉ http/https, cổng 80/443, không user:pass trong URL;
 * - mọi địa chỉ IP (kể cả sau DNS, mỗi lần chuyển hướng) phải là IP công khai;
 * - IP được kiểm tra ngay trong lookup của socket nên không bị DNS rebinding;
 * - giới hạn thời gian, số lần chuyển hướng và dung lượng (sau giải nén).
 */
export class SafeFetchError extends Error {}

export interface SafeFetchResult { url: string; status: number; contentType: string; body: Buffer }

const UA = "Mozilla/5.0 (compatible; DienMatTroiBot/1.0; +https://dienmatroi.online)";

export function assertSafeUrl(raw: string): URL {
  let u: URL;
  try { u = new URL(raw.trim()); } catch { throw new SafeFetchError("Link không hợp lệ"); }
  if (u.protocol !== "https:" && u.protocol !== "http:") throw new SafeFetchError("Chỉ nhận link http hoặc https");
  if (u.username || u.password) throw new SafeFetchError("Link không được chứa tài khoản/mật khẩu");
  if (u.port && u.port !== "80" && u.port !== "443") throw new SafeFetchError("Chỉ nhận cổng 80/443");
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(host) && !isPublicIp(host)) throw new SafeFetchError("Không được truy cập địa chỉ nội bộ");
  if (/^(localhost|.*\.localhost|.*\.local|.*\.internal)$/i.test(host)) throw new SafeFetchError("Không được truy cập địa chỉ nội bộ");
  return u;
}

type LookupCb = (err: NodeJS.ErrnoException | null, address: string | LookupAddress[], family?: number) => void;

/** lookup thay thế cho socket: phân giải rồi chặn mọi IP không công khai. */
function guardedLookup(hostname: string, options: { all?: boolean; family?: number }, cb: LookupCb) {
  dnsLookup(hostname, { all: true, family: options.family }, (err, addresses) => {
    if (err) return cb(err, []);
    const list = addresses as LookupAddress[];
    if (!list.length || list.some((a) => !isPublicIp(a.address))) {
      const e = new Error("Tên miền trỏ tới địa chỉ nội bộ") as NodeJS.ErrnoException;
      e.code = "EBLOCKED";
      return cb(e, []);
    }
    if (options.all) return cb(null, list);
    cb(null, list[0].address, list[0].family);
  });
}

function requestOnce(u: URL, accept: string, signal: AbortSignal): Promise<http.IncomingMessage> {
  return new Promise((resolve, reject) => {
    const mod = u.protocol === "https:" ? https : http;
    const req = mod.request(u, {
      method: "GET",
      headers: { "user-agent": UA, accept, "accept-language": "vi,en;q=0.8", "accept-encoding": "gzip, deflate, br" },
      lookup: guardedLookup as unknown as typeof dnsLookup,
      signal,
    }, resolve);
    req.on("error", reject);
    req.end();
  });
}

function decoded(res: http.IncomingMessage): Readable {
  const enc = String(res.headers["content-encoding"] ?? "").toLowerCase();
  if (enc === "gzip" || enc === "x-gzip") return res.pipe(zlib.createGunzip());
  if (enc === "deflate") return res.pipe(zlib.createInflate());
  if (enc === "br") return res.pipe(zlib.createBrotliDecompress());
  return res;
}

export async function safeFetch(raw: string, opts: { maxBytes: number; accept?: string; timeoutMs?: number; allowTypes?: RegExp }): Promise<SafeFetchResult> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? 20_000);
  try {
    let u = assertSafeUrl(raw);
    for (let hop = 0; hop <= 4; hop++) {
      let res: http.IncomingMessage;
      try {
        res = await requestOnce(u, opts.accept ?? "text/html,application/xhtml+xml,*/*;q=0.8", ctrl.signal);
      } catch (e) {
        const err = e as NodeJS.ErrnoException;
        if (err.code === "EBLOCKED") throw new SafeFetchError("Không được truy cập địa chỉ nội bộ");
        if (ctrl.signal.aborted) throw new SafeFetchError("Trang hãng phản hồi quá chậm");
        throw new SafeFetchError("Không kết nối được tới trang hãng");
      }
      const status = res.statusCode ?? 0;
      if (status >= 300 && status < 400 && res.headers.location) {
        res.resume();
        if (hop === 4) throw new SafeFetchError("Chuyển hướng quá nhiều lần");
        u = assertSafeUrl(new URL(res.headers.location, u).toString());
        continue;
      }
      if (status >= 400) { res.resume(); throw new SafeFetchError(`Trang hãng trả lỗi ${status}`); }
      const contentType = String(res.headers["content-type"] ?? "").toLowerCase();
      if (opts.allowTypes && !opts.allowTypes.test(contentType)) { res.resume(); throw new SafeFetchError(`Định dạng không hỗ trợ (${contentType || "không rõ"})`); }
      const declared = Number(res.headers["content-length"] ?? 0);
      if (declared > opts.maxBytes * 4) { res.resume(); throw new SafeFetchError("File quá lớn"); }
      const chunks: Buffer[] = [];
      let size = 0;
      for await (const chunk of decoded(res)) {
        size += (chunk as Buffer).length;
        if (size > opts.maxBytes) { res.destroy(); throw new SafeFetchError("File quá lớn"); }
        chunks.push(chunk as Buffer);
      }
      return { url: u.toString(), status, contentType, body: Buffer.concat(chunks) };
    }
    throw new SafeFetchError("Chuyển hướng quá nhiều lần");
  } finally {
    clearTimeout(timer);
  }
}
