import Link from "next/link";
import { desc, ilike, or, sql, eq } from "drizzle-orm";
import { getDb } from "@/db";
import * as s from "@/db/schema";
import { fmtDateTime } from "@/lib/time";

export default async function ClientesPage({ searchParams }: PageProps<"/admin/clientes">) {
  const { q } = await searchParams;
  const term = typeof q === "string" ? q.trim() : "";
  const db = await getDb();
  const rows = await db
    .select({
      id: s.customers.id,
      name: s.customers.name,
      phone: s.customers.phone,
      visits: sql<number>`count(${s.appointments.id}) filter (where ${s.appointments.status} = 'done')::int`,
      noShows: sql<number>`count(${s.appointments.id}) filter (where ${s.appointments.status} = 'no_show')::int`,
      last: sql<Date | null>`max(${s.appointments.startAt}) filter (where ${s.appointments.status} in ('done','booked','confirmed'))`,
    })
    .from(s.customers)
    .leftJoin(s.appointments, eq(s.appointments.customerId, s.customers.id))
    .where(term ? or(ilike(s.customers.name, `%${term}%`), ilike(s.customers.phone, `%${term.replace(/\D/g, "") || term}%`)) : undefined)
    .groupBy(s.customers.id)
    .orderBy(desc(s.customers.createdAt))
    .limit(200);
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <h1 className="text-xl font-semibold">Clientes</h1>
        <form className="ml-auto"><input name="q" defaultValue={term} className="input" placeholder="Buscar nome ou telefone" /></form>
      </div>
      <div className="card overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="bg-stone-50 text-left text-xs text-stone-500">
            <tr><th className="p-3">Nome</th><th className="p-3">WhatsApp</th><th className="p-3">Atendimentos</th><th className="p-3">Faltas</th><th className="p-3">Último horário</th></tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id} className="border-t border-stone-100 hover:bg-brand-50/50">
                <td className="p-3"><Link href={`/admin/clientes/${c.id}`} className="text-brand-700 hover:underline">{c.name || "(sem nome)"}</Link></td>
                <td className="p-3">{c.phone}</td>
                <td className="p-3">{c.visits}</td>
                <td className={`p-3 ${c.noShows ? "text-red-600" : ""}`}>{c.noShows}</td>
                <td className="p-3">{c.last ? fmtDateTime(new Date(c.last)) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="p-4 text-sm text-stone-400">Nenhum cliente.</p>}
      </div>
    </div>
  );
}
