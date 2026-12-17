"use server";
import { assertStaff } from "@/lib/admin/auth";

export interface ChatActionState { ok?: boolean; message?: string }

const UUID = /^[0-9a-f-]{36}$/;

/** Nhân viên trả lời khách: lưu ở trạng thái chờ, Omni Bot lấy về và gửi qua Zalo trong vài giây. */
export async function sendChatReply(conversationId: string, _prev: ChatActionState, fd: FormData): Promise<ChatActionState> {
  const staff = await assertStaff(["super_admin", "sales"]);
  if (!UUID.test(conversationId)) return { message: "Hội thoại không hợp lệ" };
  const body = String(fd.get("body") ?? "").trim();
  if (!body) return { message: "Chưa nhập nội dung" };
  if (body.length > 2000) return { message: "Tin nhắn quá dài (tối đa 2.000 ký tự)" };
  const { error } = await staff.supabase.from("chat_messages").insert({
    conversation_id: conversationId, direction: "staff", body, status: "pending", staff_id: staff.userId,
    sender_name: staff.fullName || staff.email,
  });
  if (error) return { message: error.code === "42501" ? "Không có quyền gửi tin" : "Không gửi được, thử lại" };
  return { ok: true, message: "Đã gửi – bot sẽ chuyển tới khách trong vài giây." };
}

/** Bật / tắt bot tự trả lời riêng cho 1 khách (khi nhân viên muốn tự chăm sóc). */
export async function setChatBotOff(conversationId: string, off: boolean): Promise<ChatActionState> {
  const staff = await assertStaff(["super_admin", "sales"]);
  if (!UUID.test(conversationId)) return { message: "Hội thoại không hợp lệ" };
  const { error } = await staff.supabase.from("chat_conversations").update({ bot_off: off }).eq("id", conversationId);
  return error ? { message: "Không lưu được" } : { ok: true, message: off ? "Đã tắt bot cho khách này" : "Đã bật lại bot" };
}

/** Đánh dấu đã đọc khi nhân viên mở hội thoại. "Cần trả lời" giữ nguyên tới khi có người trả lời. */
export async function markChatRead(conversationId: string): Promise<void> {
  const staff = await assertStaff(["super_admin", "sales"]);
  if (!UUID.test(conversationId)) return;
  await staff.supabase.from("chat_conversations").update({ unread: 0 }).eq("id", conversationId).gt("unread", 0);
}

/** Bỏ cờ "cần trả lời" khi nhân viên đã xử lý ngoài Zalo (gọi điện…). */
export async function clearNeedsReply(conversationId: string): Promise<ChatActionState> {
  const staff = await assertStaff(["super_admin", "sales"]);
  if (!UUID.test(conversationId)) return { message: "Hội thoại không hợp lệ" };
  const { error } = await staff.supabase.from("chat_conversations").update({ needs_reply: false, unread: 0 }).eq("id", conversationId);
  return error ? { message: "Không lưu được" } : { ok: true };
}
