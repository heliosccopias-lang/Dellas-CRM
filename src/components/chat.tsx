import { fmtDateTime } from "@/lib/time";

const STYLE: Record<string, string> = {
  customer: "bg-white border border-stone-200 self-start",
  ai: "bg-brand-100 self-end",
  staff: "bg-emerald-100 self-end",
  system: "bg-stone-100 self-end text-stone-600",
};
const WHO: Record<string, string> = { customer: "Cliente", ai: "IA", staff: "Equipe", system: "Automático" };

export function ChatLog({ messages }: { messages: { id: number; author: string; body: string; createdAt: Date }[] }) {
  return (
    <div className="flex flex-col gap-2">
      {messages.map((m) => (
        <div key={m.id} className={`max-w-[80%] whitespace-pre-wrap rounded-xl px-3 py-2 text-sm ${STYLE[m.author] ?? ""}`}>
          <div className="mb-0.5 text-[10px] uppercase tracking-wide text-stone-400">
            {WHO[m.author] ?? m.author} · {fmtDateTime(m.createdAt)}
          </div>
          {m.body}
        </div>
      ))}
      {!messages.length && <p className="text-sm text-stone-400">Nenhuma mensagem.</p>}
    </div>
  );
}
