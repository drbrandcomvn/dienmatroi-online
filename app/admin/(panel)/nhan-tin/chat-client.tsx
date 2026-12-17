"use client";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bot, BotOff, Check, Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { clearNeedsReply, markChatRead, sendChatReply, setChatBotOff, type ChatActionState } from "../../chat-actions";

/** Tự tải lại danh sách + tin nhắn mỗi 5 giây khi tab đang mở (không cần F5). */
export function AutoRefresh({ seconds = 5 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => { if (document.visibilityState === "visible") router.refresh(); }, seconds * 1000);
    return () => clearInterval(t);
  }, [router, seconds]);
  return null;
}

/** Cuộn xuống tin mới nhất; đánh dấu đã đọc. */
export function ThreadEffects({ conversationId, unread, lastId }: { conversationId: string; unread: number; lastId: number }) {
  useEffect(() => { if (unread > 0) void markChatRead(conversationId); }, [conversationId, unread]);
  useEffect(() => { document.getElementById("chat-end")?.scrollIntoView({ block: "end" }); }, [conversationId, lastId]);
  return null;
}

export function ReplyForm({ conversationId, botOff }: { conversationId: string; botOff: boolean }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState(
    async (prev: ChatActionState, fd: FormData) => {
      const r = await sendChatReply(conversationId, prev, fd);
      if (r.ok) { formRef.current?.reset(); router.refresh(); }
      return r;
    }, {});
  return (
    <form ref={formRef} action={action} className="space-y-2 border-t bg-card p-3">
      {!botOff && <p className="text-xs text-muted-foreground">Khi anh/chị trả lời, bot tự nhường khách này 60 phút.</p>}
      <div className="flex gap-2">
        <Textarea name="body" rows={2} maxLength={2000} required placeholder="Nhập tin trả lời khách… (Enter để gửi, Shift+Enter xuống dòng)" className="min-h-[44px] flex-1"
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); formRef.current?.requestSubmit(); } }} />
        <Button type="submit" disabled={pending} aria-label="Gửi">{pending ? <Loader2 className="animate-spin" /> : <Send />}</Button>
      </div>
      {state.message && <p role={state.ok ? "status" : "alert"} className={`text-xs ${state.ok ? "text-primary" : "text-destructive"}`}>{state.message}</p>}
    </form>
  );
}

export function ThreadActions({ conversationId, botOff, needsReply }: { conversationId: string; botOff: boolean; needsReply: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button type="button" size="sm" variant={botOff ? "default" : "outline"} disabled={pending}
        onClick={() => start(async () => { const r = await setChatBotOff(conversationId, !botOff); setMsg(r.message ?? null); router.refresh(); })}>
        {botOff ? <><Bot /> Bật lại bot</> : <><BotOff /> Tắt bot cho khách này</>}
      </Button>
      {needsReply && (
        <Button type="button" size="sm" variant="ghost" disabled={pending}
          onClick={() => start(async () => { await clearNeedsReply(conversationId); router.refresh(); })}>
          <Check /> Đã xử lý
        </Button>
      )}
      {msg && <span role="status" className="text-xs text-muted-foreground">{msg}</span>}
    </div>
  );
}
