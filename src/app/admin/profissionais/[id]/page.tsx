import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq, gte } from "drizzle-orm";
import { getDb } from "@/db";
import * as s from "@/db/schema";
import { listServices } from "@/lib/booking";
import { fmtDateTime, hhmm, weekdayName } from "@/lib/time";
import { StatusForm } from "@/components/status-form";
import { deleteProfessionalAction, deleteTimeOffAction, saveProfessionalAction } from "../../actions";
import { TimeOffForm } from "../time-off-form";
import { HoursForm } from "./hours-form";

export default async function ProfissionalPage({ params }: PageProps<"/admin/profissionais/[id]">) {
  const id = Number((await params).id);
  const db = await getDb();
  const [p] = await db.select().from(s.professionals).where(eq(s.professionals.id, id));
  if (!p) notFound();
  const services = await listServices(db, false);
  const mine = new Set(
    (await db.select().from(s.professionalServices).where(eq(s.professionalServices.professionalId, id))).map((x) => x.serviceId),
  );
  const hours = await db.select().from(s.workingHours).where(eq(s.workingHours.professionalId, id)).orderBy(asc(s.workingHours.startMin));
  const offs = await db
    .select()
    .from(s.timeOff)
    .where(and(eq(s.timeOff.professionalId, id), gte(s.timeOff.endAt, new Date())))
    .orderBy(asc(s.timeOff.startAt));

  const byDay = Array.from({ length: 7 }, (_, wd) =>
    hours.filter((h) => h.weekday === wd).map((h) => `${hhmm(h.startMin)}-${hhmm(h.endMin)}`).join(", "),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/admin/profissionais" className="btn-ghost">← Profissionais</Link>
        <h1 className="text-xl font-semibold">{p.name}</h1>
        {!p.active && <span className="rounded-full bg-stone-200 px-2 py-0.5 text-xs text-stone-600">inativo</span>}
        <StatusForm action={deleteProfessionalAction} confirm={`Excluir ${p.name}? Se tiver agendamentos no histórico, será só desativado.`} className="ml-auto flex items-center gap-2">
          <input type="hidden" name="id" value={p.id} />
          <button className="rounded-lg border border-red-200 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50">Excluir profissional</button>
        </StatusForm>
      </div>
      <section className="card">
        <h2 className="mb-3 font-semibold">Dados e serviços</h2>
        <StatusForm action={saveProfessionalAction} className="space-y-3">
          <input type="hidden" name="id" value={p.id} />
          <input type="hidden" name="servicesForm" value="1" />
          <div className="flex flex-wrap gap-3">
            <div><label className="label">Nome</label><input name="name" defaultValue={p.name} className="input" /></div>
            <div><label className="label">WhatsApp</label><input name="phone" defaultValue={p.phone} className="input" /></div>
            <div>
              <label className="label">Situação</label>
              <select name="active" defaultValue={p.active ? "on" : "off"} className="input">
                <option value="on">Ativo</option><option value="off">Inativo</option>
              </select>
            </div>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {services.map((sv) => (
              <label key={sv.id} className="flex items-center gap-1.5 text-sm">
                <input type="checkbox" name="serviceIds" value={sv.id} defaultChecked={mine.has(sv.id)} /> {sv.name}
              </label>
            ))}
          </div>
          <button className="btn mr-3">Salvar</button>
        </StatusForm>
      </section>
      <section className="card">
        <h2 className="mb-1 font-semibold">Horário de trabalho</h2>
        <p className="mb-3 text-sm text-stone-500">Ex.: <code>09:00-12:00, 13:00-19:00</code>. Deixe vazio nos dias de folga.</p>
        <HoursForm professionalId={p.id} days={byDay.map((v, wd) => ({ wd, name: weekdayName(wd), value: v }))} />
      </section>
      <section className="card">
        <h2 className="mb-3 font-semibold">Folgas e bloqueios</h2>
        <ul className="mb-4 space-y-1 text-sm">
          {offs.map((o) => (
            <li key={o.id} className="flex items-center gap-2">
              {fmtDateTime(o.startAt)} até {fmtDateTime(o.endAt)} {o.reason && `· ${o.reason}`}
              <form action={deleteTimeOffAction}><input type="hidden" name="id" value={o.id} /><button className="text-xs text-red-600">remover</button></form>
            </li>
          ))}
          {!offs.length && <li className="text-stone-400">Nenhum bloqueio futuro.</li>}
        </ul>
        <TimeOffForm professionalId={p.id} />
      </section>
    </div>
  );
}
