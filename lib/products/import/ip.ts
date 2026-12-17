import net from "node:net";

/** true nếu IP là địa chỉ công khai trên Internet (không nội bộ, loopback, link-local, multicast, dự trữ…). */
export function isPublicIp(ip: string): boolean {
  const v = net.isIP(ip);
  if (v === 4) return isPublicV4(ip);
  if (v === 6) return isPublicV6(ip.toLowerCase());
  return false;
}

function v4ToInt(ip: string): number {
  return ip.split(".").reduce((n, o) => (n << 8) + Number(o), 0) >>> 0;
}

const V4_BLOCKED: [string, number][] = [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
  ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16],
  ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
];

function isPublicV4(ip: string): boolean {
  const n = v4ToInt(ip);
  return !V4_BLOCKED.some(([base, bits]) => {
    const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
    return (n & mask) === (v4ToInt(base) & mask);
  });
}

function expandV6(ip: string): number[] | null {
  let s = ip.split("%")[0];
  const m = s.match(/^(.*:)(\d+\.\d+\.\d+\.\d+)$/);
  if (m) {
    if (net.isIP(m[2]) !== 4) return null;
    const n = v4ToInt(m[2]);
    s = `${m[1]}${(n >>> 16).toString(16)}:${(n & 0xffff).toString(16)}`;
  }
  const halves = s.split("::");
  if (halves.length > 2) return null;
  const parse = (x: string) => (x ? x.split(":").map((g) => parseInt(g, 16)) : []);
  const h = parse(halves[0]);
  const r = halves.length === 2 ? parse(halves[1]) : [];
  const fill = 8 - h.length - r.length;
  if (halves.length === 1 ? fill !== 0 : fill < 0) return null;
  const parts = [...h, ...Array(halves.length === 2 ? fill : 0).fill(0), ...r];
  return parts.length === 8 && parts.every((g) => Number.isInteger(g) && g >= 0 && g <= 0xffff) ? parts : null;
}

function isPublicV6(ip: string): boolean {
  const p = expandV6(ip);
  if (!p) return false;
  if (p.every((x) => x === 0)) return false; // ::
  if (p.slice(0, 7).every((x) => x === 0) && p[7] === 1) return false; // ::1
  const embedded = (a: number, b: number) => `${a >> 8}.${a & 255}.${b >> 8}.${b & 255}`;
  if (p.slice(0, 5).every((x) => x === 0) && p[5] === 0xffff) return isPublicV4(embedded(p[6], p[7])); // ::ffff:a.b.c.d
  if (p.slice(0, 6).every((x) => x === 0)) return false; // ::a.b.c.d (cũ)
  if (p[0] === 0x64 && p[1] === 0xff9b) return isPublicV4(embedded(p[6], p[7])); // NAT64
  if ((p[0] & 0xfe00) === 0xfc00) return false; // fc00::/7 ULA
  if ((p[0] & 0xffc0) === 0xfe80) return false; // link-local
  if ((p[0] & 0xff00) === 0xff00) return false; // multicast
  if (p[0] === 0x2001 && p[1] === 0x0db8) return false; // tài liệu
  if (p[0] === 0x2002) return false; // 6to4
  if (p[0] === 0x2001 && p[1] === 0) return false; // Teredo
  return true;
}
