import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { pageAccountId, parseMessengerWebhook, verifyMetaSignature } from "@/lib/meta/parse";

const PAGE = "561084820428995";

describe("verifyMetaSignature", () => {
  const body = JSON.stringify({ object: "page", entry: [] });
  const sig = "sha256=" + createHmac("sha256", "app-secret").update(body).digest("hex");
  it("chấp nhận chữ ký đúng", () => expect(verifyMetaSignature(body, sig, "app-secret")).toBe(true));
  it("từ chối chữ ký sai / thiếu", () => {
    expect(verifyMetaSignature(body, sig, "other")).toBe(false);
    expect(verifyMetaSignature(body + " ", sig, "app-secret")).toBe(false);
    expect(verifyMetaSignature(body, null, "app-secret")).toBe(false);
    expect(verifyMetaSignature(body, "sha1=abc", "app-secret")).toBe(false);
  });
});

describe("parseMessengerWebhook", () => {
  it("đọc tin khách nhắn và tin Page gửi (echo)", () => {
    const ev = parseMessengerWebhook({
      object: "page",
      entry: [{ id: PAGE, time: 1, messaging: [
        { sender: { id: "u1" }, recipient: { id: PAGE }, timestamp: 1797837000000, message: { mid: "m1", text: "Tư vấn giúp em, sđt 0912 345 678" } },
        { sender: { id: PAGE }, recipient: { id: "u1" }, timestamp: 1797837060000, message: { mid: "m2", text: "Dạ em gọi ngay ạ", is_echo: true, app_id: 123 } },
        { sender: { id: "u1" }, recipient: { id: PAGE }, timestamp: 1797837120000, message: { mid: "m3", attachments: [{ type: "image", payload: { url: "https://cdn.example/a.jpg" } }] } },
        { sender: { id: "u1" }, recipient: { id: PAGE }, timestamp: 1, read: { watermark: 1 } },
      ] }],
    });
    expect(ev).toHaveLength(3);
    expect(ev[0]).toMatchObject({ pageId: PAGE, psid: "u1", from: "customer", mid: "m1" });
    expect(ev[1]).toMatchObject({ psid: "u1", from: "staff", appId: "123" });
    expect(ev[2].text).toBe("🖼 Hình ảnh: https://cdn.example/a.jpg");
  });
  it("bỏ qua dữ liệu không phải Page", () => {
    expect(parseMessengerWebhook({ object: "instagram", entry: [] })).toEqual([]);
    expect(parseMessengerWebhook(null)).toEqual([]);
  });
  it("mã tài khoản Fanpage", () => expect(pageAccountId(PAGE)).toBe(`page:${PAGE}`));
});
