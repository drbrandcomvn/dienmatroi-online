import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireStaff } from "@/lib/admin/auth";
import { formatDateTime } from "@/lib/utils/format";
import { AutoRefresh, ReplyForm, ThreadActions, ThreadEffects } from "./chat-client";

export const instant = false;

const CHANNEL: Record<string, { label: string; cls: string }> = {
  zalo: { label: "Zalo", cls: "bg-blue-600 text-white" },
  messenger: { label: "Messenger", cls: "bg-violet-600 text-white" },
  instagram: { label: "Instagram", cls: "bg-pink-600 text-white" },
  telegram: { label: "Telegram", cls: "bg-sky-600 text-white" },
  whatsapp: { label: "WhatsApp", cls: "bg-green-600 text-white" },
};
const sel = "h-10 rounded-md border bg-background px-3 text-sm";
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

interface Conv {
  id: string; channel: string; account_name: string | null; customer_name: string | null; customer_phone: string | null;
  last_text: string | null; last_from: string | null; last_at: string; unread: number; needs_reply: boolean; bot_off: boolean;
}
interface Msg { id: number; direction: "customer" | "bot" | "staff"; body: string; sender_name: string | null; status: string; error: string | null; created_at: string }

export default async function ChatInboxPage({ searchParams }: PageProps<"/admin/nhan-tin">) {
  const staff = await requireStaff(["super_admin", "sales"]);
  const p = await searchParams;
  const cid = one(p.c);
  const onlyNeed = one(p.loc) === "can-tra-loi";
  const channel = one(p.kenh);
  const q = one(p.q).trim().slice(0, 80);

  let list = staff.supabase.from("chat_conversations")
    .select("id, channel, account_name, customer_name, customer_phone, last_text, last_from, last_at, unread, needs_reply, bot_off")
    .order("last_at", { ascending: false }).limit(150);
  if (onlyNeed) list = list.eq("needs_reply", true);
  if (CHANNEL[channel]) list = list.eq("channel", channel);
  if (q) {
    const like = `%${q.replace(/[%_,()]/g, " ")}%`;
    list = list.or(`customer_name.ilike.${like},customer_phone.ilike.${like},last_text.ilike.${like}`);
  }
  const [{ data: convData, error }, { count: needCount }] = await Promise.all([
    list,
    staff.supabase.from("chat_conversations").select("id", { count: "exact", head: true }).eq("needs_reply", true),
  ]);
  const convs = (convData ?? []) as Conv[];

  let active: Conv | null = null;
  let msgs: Msg[] = [];
  if (/^[0-9a-f-]{36}$/.test(cid)) {
    const [{ data: c }, { data: m }] = await Promise.all([
      staff.supabase.from("chat_conversations")
        .select("id, channel, account_name, customer_name, customer_phone, last_text, last_from, last_at, unread, needs_reply, bot_off").eq("id", cid).maybeSingle(),
      staff.supabase.from("chat_messages").select("id, direction, body, sender_name, status, error, created_at")
        .eq("conversation_id", cid).order("created_at", { ascending: false }).limit(200),
    ]);
    active = (c as Conv | null) ?? null;
    msgs = ((m ?? []) as Msg[]).reverse();
  }
  const keep = (extra: Record<string, string>) => {
    const sp = new URLSearchParams({ ...(onlyNeed ? { loc: "can-tra-loi" } : {}), ...(channel ? { kenh: channel } : {}), ...(q ? { q } : {}), ...extra });
    const s = sp.toString();
    return `/admin/nhan-tin/${s ? `?${s}` : ""}`;
  };

  return (
    <div className="space-y-4">
      <AutoRefresh />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Nhắn tin <span className="text-base font-normal text-muted-foreground">Zalo · tin khách nhắn tới</span></h1>
        <Button asChild variant={onlyNeed ? "default" : "outline"} size="sm">
          <Link href={onlyNeed ? keep({ loc: "" }).replace(/loc=&?/, "") : keep({ loc: "can-tra-loi" })}>Cần trả lời ({needCount ?? 0})</Link>
        </Button>
      </div>
      {error && <p role="alert" className="text-destructive">Lỗi: {error.message}</p>}
      <div className="grid overflow-hidden rounded-xl border bg-card lg:h-[calc(100vh-11rem)] lg:grid-cols-[340px_1fr]">
        <aside className="flex min-h-0 flex-col border-b lg:border-r lg:border-b-0">
          <form method="get" className="flex gap-2 border-b p-3">
            {onlyNeed && <input type="hidden" name="loc" value="can-tra-loi" />}
            <input name="q" defaultValue={q} placeholder="Tìm tên, SĐT, nội dung" className={`${sel} min-w-0 flex-1`} />
            <select name="kenh" defaultValue={channel} className={sel} aria-label="Kênh">
              <option value="">Tất cả</option>{Object.entries(CHANNEL).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            <Button type="submit" size="sm" variant="outline" className="h-10">Lọc</Button>
          </form>
          <ul className="min-h-0 flex-1 overflow-y-auto">
            {convs.map((c) => (
              <li key={c.id}>
                <Link href={keep({ c: c.id })} className={`block border-b p-3 hover:bg-muted/50 ${c.id === active?.id ? "bg-muted" : ""}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`truncate ${c.unread ? "font-bold" : "font-medium"}`}>{c.customer_name || c.customer_phone || "Khách"}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">{formatDateTime(c.last_at).slice(0, 11)}</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="truncate text-sm text-muted-foreground">{c.last_from === "bot" ? "🤖 " : c.last_from === "staff" ? "👤 " : ""}{c.last_text}</span>
                    <span className="flex shrink-0 items-center gap-1">
                      {c.needs_reply && <span className="rounded-full bg-destructive px-1.5 text-xs font-bold text-white">{c.unread > 1 ? c.unread : "!"}</span>}
                      <span className={`rounded px-1.5 text-[11px] font-semibold ${CHANNEL[c.channel]?.cls ?? ""}`}>{CHANNEL[c.channel]?.label ?? c.channel}</span>
                    </span>
                  </div>
                  {c.bot_off && <p className="mt-0.5 text-xs text-muted-foreground">Bot đang tắt</p>}
                </Link>
              </li>
            ))}
            {convs.length === 0 && <li className="p-6 text-center text-sm text-muted-foreground">Chưa có tin nhắn. Khi khách nhắn Zalo, tin sẽ hiện ở đây.</li>}
          </ul>
        </aside>

        <section className="flex min-h-[60vh] min-w-0 flex-col">
          {!active ? (
            <div className="m-auto p-6 text-center text-muted-foreground">Chọn một hội thoại bên trái để xem và trả lời.</div>
          ) : (
            <>
              <ThreadEffects conversationId={active.id} unread={active.unread} lastId={msgs.at(-1)?.id ?? 0} />
              <header className="flex flex-wrap items-center justify-between gap-2 border-b p-3">
                <div>
                  <p className="font-semibold">{active.customer_name || "Khách"} <Badge className={CHANNEL[active.channel]?.cls}>{CHANNEL[active.channel]?.label}</Badge></p>
                  <p className="text-xs text-muted-foreground">
                    {active.customer_phone ? <a href={`tel:${active.customer_phone}`} className="text-primary">{active.customer_phone}</a> : "Chưa có SĐT"}
                    {active.account_name ? ` · qua tài khoản ${active.account_name}` : ""}
                  </p>
                </div>
                <ThreadActions conversationId={active.id} botOff={active.bot_off} needsReply={active.needs_reply} />
              </header>
              <div className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-surface p-4">
                {msgs.map((m) => (
                  <div key={m.id} className={`flex ${m.direction === "customer" ? "justify-start" : "justify-end"}`}>
                    <div className={`max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-sm ${m.direction === "customer" ? "bg-card" : m.direction === "bot" ? "bg-blue-100 dark:bg-blue-950" : "bg-green-100 dark:bg-green-950"}`}>
                      <p className="mb-0.5 text-[11px] text-muted-foreground">
                        {m.direction === "customer" ? "Khách" : m.direction === "bot" ? "🤖 Bot" : `👤 ${m.sender_name || "Nhân viên"}`} · {formatDateTime(m.created_at)}
                        {m.status === "pending" || m.status === "sending" ? " · đang gửi…" : m.status === "failed" ? " · ❌ chưa gửi được" : ""}
                      </p>
                      {m.body}
                      {m.status === "failed" && m.error && <p className="mt-1 text-xs text-destructive">{m.error}</p>}
                    </div>
                  </div>
                ))}
                {msgs.length === 0 && <p className="text-center text-sm text-muted-foreground">Chưa có tin nhắn.</p>}
                <div id="chat-end" />
              </div>
              <ReplyForm conversationId={active.id} botOff={active.bot_off} />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
