import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import * as s from "@/db/schema";
import { aiConfigured } from "@/lib/ai";
import { ChatLog } from "@/components/chat";
import { resetSimulationAction } from "../actions";
import { SimForm } from "./sim-form";

const SIM_PHONE = "5500000000000";

export default async function SimuladorPage() {
  const db = await getDb();
  const [conv] = await db.select().from(s.conversations).where(eq(s.conversations.phone, SIM_PHONE));
  const msgs = conv
    ? await db.select().from(s.messages).where(eq(s.messages.conversationId, conv.id)).orderBy(asc(s.messages.createdAt))
    : [];
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center gap-3">
        <h1 className="text-xl font-semibold">Testar a secretária</h1>
        <form action={resetSimulationAction} className="ml-auto">
          <input type="hidden" name="phone" value={SIM_PHONE} />
          <button className="btn-ghost">Recomeçar conversa</button>
        </form>
      </div>
      <p className="text-sm text-stone-500">
        Converse como se fosse uma cliente no WhatsApp. Os agendamentos feitos aqui são reais na agenda (cliente de teste {SIM_PHONE}).
      </p>
      {!aiConfigured() && (
        <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Falta configurar ANTHROPIC_API_KEY para a IA responder.</div>
      )}
      <div className="card min-h-64 bg-[#efe7dd]"><ChatLog messages={msgs} /></div>
      <SimForm phone={SIM_PHONE} />
    </div>
  );
}
