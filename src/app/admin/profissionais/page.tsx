import Link from "next/link";
import { asc } from "drizzle-orm";
import { getDb } from "@/db";
import * as s from "@/db/schema";
import { StatusForm } from "@/components/status-form";
import { saveProfessionalAction } from "../actions";

export default async function ProfissionaisPage() {
  const db = await getDb();
  const profs = await db.select().from(s.professionals).orderBy(asc(s.professionals.name));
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
      <p className="text-sm text-stone-500">
        Feriados e dias em que o salão fecha ficam em{" "}
        <Link href="/admin/configuracoes#feriados" className="text-brand-700 underline">Configurações → Feriados e dias fechados</Link>.
        Folgas de uma profissional ficam na página dela.
      </p>
    </div>
  );
}
