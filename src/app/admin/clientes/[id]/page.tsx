import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import * as s from "@/db/schema";
import { appointmentDetails } from "@/lib/booking";
import { fmtDateTime, fmtMoney } from "@/lib/time";
import { StatusForm } from "@/components/status-form";
import { saveCustomerAction } from "../../actions";

const STATUS: Record<string, string> = { booked: "Aguardando", confirmed: "Confirmado", done: "Atendido", no_show: "Faltou", cancelled: "Cancelado" };

export default async function ClientePage({ params }: PageProps<"/admin/clientes/[id]">) {
  const id = Number((await params).id);
  const db = await getDb();
  const [c] = await db.select().from(s.customers).where(eq(s.customers.id, id));
  if (!c) notFound();
  const history = (await appointmentDetails(db, eq(s.appointments.customerId, id))).reverse();
  const [conv] = await db.select().from(s.conversations).where(eq(s.conversations.phone, c.phone));
  const spent = history.filter((h) => h.status === "done").reduce((a, h) => a + h.priceCents, 0);
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <h1 className="text-xl font-semibold">{c.name || c.phone}</h1>
        {conv && <Link href={`/admin/conversas/${conv.id}`} className="btn-ghost">Ver conversa</Link>}
        <a href={`https://wa.me/${c.phone}`} target="_blank" className="btn-ghost">Abrir no WhatsApp ↗</a>
      </div>
      <section className="card">
        <StatusForm action={saveCustomerAction} className="space-y-3">
          <input type="hidden" name="id" value={c.id} />
          <div className="flex flex-wrap gap-3">
            <div><label className="label">Nome</label><input name="name" defaultValue={c.name} className="input" /></div>
            <div><label className="label">WhatsApp</label><input value={c.phone} readOnly className="input bg-stone-50" /></div>
            <div><label className="label">Total gasto</label><input value={fmtMoney(spent)} readOnly className="input bg-stone-50" /></div>
          </div>
          <div><label className="label">Notas internas (o cliente não vê)</label><textarea name="notes" defaultValue={c.notes} rows={3} className="input" /></div>
          <button className="btn mr-3">Salvar</button>
        </StatusForm>
      </section>
      <section className="card">
        <h2 className="mb-3 font-semibold">Histórico</h2>
        <ul className="divide-y divide-stone-100 text-sm">
          {history.map((h) => (
            <li key={h.id} className="flex justify-between py-2">
              <span>{fmtDateTime(h.startAt)} · {h.serviceName} com {h.professionalName}</span>
              <span className="text-stone-500">{STATUS[h.status]} · {fmtMoney(h.priceCents)}</span>
            </li>
          ))}
          {!history.length && <li className="py-2 text-stone-400">Sem agendamentos.</li>}
        </ul>
      </section>
    </div>
  );
}
