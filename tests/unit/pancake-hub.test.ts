import { describe, expect, it } from "vitest";
import { pancakeAccountId, pancakeChannel, parsePancakeWebhook } from "@/lib/pancake/parse";

const PAGE = "561084820428995";
const base = (msg: Record<string, unknown>, convType = "INBOX") => ({
  page_id: PAGE, event_type: "messaging",
  data: { conversation: { id: `${PAGE}_u1`, type: convType, from: { id: "u1", name: "Anh Nam" } }, message: { id: "m1", conversation_id: `${PAGE}_u1`, page_id: PAGE, type: convType, inserted_at: "2026-12-23T03:00:00.000000", ...msg } },
});

describe("parsePancakeWebhook", () => {
  it("đọc tin khách nhắn, giờ UTC và SĐT", () => {
    const e = parsePancakeWebhook(base({ message: "Tư vấn hệ 5kW giúp em", from: { id: "u1", name: "Anh Nam", page_customer_id: "c1" }, phone_info: [{ phone_number: "0912 345 678" }] }));
    expect(e).toMatchObject({ channel: "messenger", from: "customer", conversationId: `${PAGE}_u1`, customerName: "Anh Nam", mid: "m1", phone: "0912345678", at: "2026-12-23T03:00:00.000Z" });
  });
  it("nhận biết tin Fanpage (Botcake / nhân viên) và lấy tên khách từ hội thoại", () => {
    const e = parsePancakeWebhook(base({ message: "Dạ <b>chào anh</b>", from: { id: PAGE, name: "Ánh Dương Solar" } }));
    expect(e).toMatchObject({ from: "page", customerName: "Anh Nam", text: "Dạ chào anh" });
  });
  it("tin chỉ có ảnh", () => {
    const e = parsePancakeWebhook(base({ message: "", from: { id: "u1" }, attachments: [{ type: "photo", url: "https://content.pancake.vn/a.jpg" }] }));
    expect(e?.text).toBe("🖼 Hình ảnh: https://content.pancake.vn/a.jpg");
  });
  it("bỏ qua bình luận, sự kiện khác, tin đã xoá", () => {
    expect(parsePancakeWebhook(base({ message: "hi", from: { id: "u1" } }, "COMMENT"))).toBeNull();
    expect(parsePancakeWebhook({ ...base({ message: "hi" }), event_type: "conversation" })).toBeNull();
    expect(parsePancakeWebhook(base({ message: "hi", from: { id: "u1" }, is_removed: true }))).toBeNull();
    expect(parsePancakeWebhook(null)).toBeNull();
  });
  it("kênh theo page_id", () => {
    expect(pancakeChannel(PAGE)).toBe("messenger");
    expect(pancakeChannel("igo_123")).toBe("instagram");
    expect(pancakeChannel("tt_123")).toBeNull();
    expect(pancakeAccountId(PAGE)).toBe(`pancake:${PAGE}`);
  });
});
