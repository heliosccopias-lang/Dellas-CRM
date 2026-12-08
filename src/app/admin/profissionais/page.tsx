import Link from "next/link";
import { asc, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import * as s from "@/db/schema";
import { fmtDateTime } from "@/lib/time";
import { StatusForm } from "@/components/status-form";
import { deleteTimeOffAction, saveProfessionalAction } from "../actions";
import { TimeOffForm } from "./time-off-form";

export default async function ProfissionaisPage() {
  const db = await getDb();
  const profs = await db.select().from(s.professionals).orderBy(asc(s.professionals.name));
  const holidays = await db.select().from(s.timeOff).where(isNull(s.timeOff.professionalId)).orderBy(asc(s.timeOff.startAt));
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Profissionais</h1>
      <section className="card divide-y divide-stone-100">
        {profs.map((p) => (
          <Link key={p.id} href={`/admin/profissionais/${p.id}`} className="flex items-center justify-between py-2.5 hover:text-brand-700">
            <span className={p.active ? "" : "text-stone-400"}>{p.name}{!p.active && " (inativo)"}</span>
            <span className="text-sm text-stone-400">{p.phone || "sem WhatsApp"} →</span>
          </Link>
        ))}
      </section>
      <section className="card">
        <h2 className="mb-3 font-semibold">Adicionar profissional</h2>
        <StatusForm action={saveProfessionalAction} className="flex flex-wrap items-end gap-2">
          <div><label className="label">Nome</label><input name="name" className="input" required /></div>
          <div><label className="label">WhatsApp (recebe a agenda do dia)</label><input name="phone" className="input" placeholder="5551999999999" /></div>
          <button className="btn">Adicionar</button>
        </StatusForm>
      </section>
      <section className="card">
        <h2 className="mb-1 font-semibold">Feriados e fechamentos do salão</h2>
        <p className="mb-3 text-sm text-stone-500">Bloqueia a agenda de todo mundo.</p>
        <ul className="mb-4 space-y-1 text-sm">
          {holidays.map((h) => (
            <li key={h.id} className="flex items-center gap-2">
              {fmtDateTime(h.startAt)} até {fmtDateTime(h.endAt)} {h.reason && `· ${h.reason}`}
              <form action={deleteTimeOffAction}><input type="hidden" name="id" value={h.id} /><button className="text-xs text-red-600">remover</button></form>
            </li>
          ))}
        </ul>
        <TimeOffForm />
      </section>
    </div>
  );
}
