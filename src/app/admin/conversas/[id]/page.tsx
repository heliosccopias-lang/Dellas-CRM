import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import * as s from "@/db/schema";
import { ChatLog } from "@/components/chat";
import { setAiPausedAction, staffReplyAction } from "../../actions";

export default async function ConversaPage({ params }: PageProps<"/admin/conversas/[id]">) {
  const id = Number((await params).id);
  const db = await getDb();
  const [c] = await db.select().from(s.conversations).where(eq(s.conversations.id, id));
  if (!c) notFound();
  const [customer] = c.customerId ? await db.select().from(s.customers).where(eq(s.customers.id, c.customerId)) : [];
  const msgs = await db.select().from(s.messages).where(eq(s.messages.conversationId, id)).orderBy(asc(s.messages.createdAt));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold">{customer?.name || c.phone}</h1>
        {customer && <Link href={`/admin/clientes/${customer.id}`} className="btn-ghost">Ficha do cliente</Link>}
        <form action={setAiPausedAction} className="ml-auto">
          <input type="hidden" name="conversationId" value={c.id} />
          <input type="hidden" name="paused" value={c.aiPaused ? "0" : "1"} />
          <button className="btn-ghost">{c.aiPaused ? "Devolver para a IA" : "Pausar IA"}</button>
        </form>
      </div>
      {c.needsHuman && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">A IA pediu ajuda: {c.humanReason}. Responda abaixo; depois clique em “Devolver para a IA”.</div>
      )}
      <div className="card max-h-[60vh] overflow-y-auto"><ChatLog messages={msgs} /></div>
      <form action={staffReplyAction} className="flex gap-2">
        <input type="hidden" name="conversationId" value={c.id} />
        <input name="body" className="input" placeholder="Responder como equipe (pausa a IA nesta conversa)" autoComplete="off" />
        <button className="btn">Enviar</button>
      </form>
    </div>
  );
}
