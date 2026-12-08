import Link from "next/link";
import { and, asc, eq, gte, lt, sql } from "drizzle-orm";
import { getDb } from "@/db";
import * as s from "@/db/schema";
import { appointmentDetails, listServices } from "@/lib/booking";
import { addDays, fmtDateLong, fmtMoney, fmtTime, localDateStr, localToDate } from "@/lib/time";
import { setAppointmentStatusAction } from "./actions";
import { NewAppointment } from "./new-appointment";

const STATUS: Record<string, [string, string]> = {
  booked: ["Aguardando", "bg-amber-100 text-amber-800"],
  confirmed: ["Confirmado", "bg-emerald-100 text-emerald-800"],
  done: ["Atendido", "bg-stone-200 text-stone-700"],
  no_show: ["Faltou", "bg-red-100 text-red-700"],
  cancelled: ["Cancelado", "bg-stone-100 text-stone-400 line-through"],
};
const SOURCE: Record<string, string> = { whatsapp: "WhatsApp", web: "Site", admin: "Painel" };

export default async function AgendaPage({ searchParams }: PageProps<"/admin">) {
  const { d } = await searchParams;
  const today = localDateStr(new Date());
  const date = typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : today;
  const db = await getDb();
  const profs = await db.select().from(s.professionals).where(eq(s.professionals.active, true)).orderBy(asc(s.professionals.name));
  const appts = await appointmentDetails(
    db,
    and(gte(s.appointments.startAt, localToDate(date, 0)), lt(s.appointments.startAt, localToDate(addDays(date, 1), 0))),
  );
  const services = await listServices(db);

  // Números do mês
  const monthStart = localToDate(`${date.slice(0, 7)}-01`, 0);
  const [y, m] = date.split("-").map(Number);
  const monthEnd = localToDate(`${m === 12 ? y + 1 : y}-${String(m === 12 ? 1 : m + 1).padStart(2, "0")}-01`, 0);
  const [stats] = await db
    .select({
      total: sql<number>`count(*) filter (where ${s.appointments.status} <> 'cancelled')::int`,
      revenue: sql<number>`coalesce(sum(${s.appointments.priceCents}) filter (where ${s.appointments.status} in ('booked','confirmed','done')),0)::int`,
      noShow: sql<number>`count(*) filter (where ${s.appointments.status} = 'no_show')::int`,
      noShowValue: sql<number>`coalesce(sum(${s.appointments.priceCents}) filter (where ${s.appointments.status} = 'no_show'),0)::int`,
      byAi: sql<number>`count(*) filter (where ${s.appointments.source} = 'whatsapp' and ${s.appointments.status} <> 'cancelled')::int`,
      confirmed: sql<number>`count(*) filter (where ${s.appointments.status} in ('confirmed','done'))::int`,
    })
    .from(s.appointments)
    .where(and(gte(s.appointments.startAt, monthStart), lt(s.appointments.startAt, monthEnd)));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="Agendamentos no mês" value={String(stats.total)} />
        <Stat label="Faturamento previsto" value={fmtMoney(stats.revenue)} />
        <Stat label="Marcados pela IA" value={String(stats.byAi)} />
        <Stat label="Confirmados" value={String(stats.confirmed)} />
        <Stat label="Faltas no mês" value={`${stats.noShow} (${fmtMoney(stats.noShowValue)})`} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Link className="btn-ghost" href={`/admin?d=${addDays(date, -1)}`}>←</Link>
        <Link className="btn-ghost" href="/admin">Hoje</Link>
        <Link className="btn-ghost" href={`/admin?d=${addDays(date, 1)}`}>→</Link>
        <h1 className="ml-2 text-xl font-semibold capitalize">{fmtDateLong(date)}</h1>
        <form className="ml-auto flex gap-2" action="/admin">
          <input type="date" name="d" defaultValue={date} className="input w-auto" />
          <button className="btn-ghost">Ir</button>
        </form>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {profs.map((p) => {
          const list = appts.filter((a) => a.professionalId === p.id);
          return (
            <section key={p.id} className="card">
              <h2 className="mb-3 font-semibold">{p.name}</h2>
              {!list.length && <p className="text-sm text-stone-400">Nenhum horário.</p>}
              <ul className="space-y-2">
                {list.map((a) => (
                  <li key={a.id} className="rounded-lg border border-stone-100 p-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-medium">
                          {fmtTime(a.startAt)}–{fmtTime(a.endAt)} · {a.serviceName}
                        </div>
                        <Link href={`/admin/clientes/${a.customerId}`} className="text-sm text-brand-700 hover:underline">
                          {a.customerName || a.customerPhone}
                        </Link>
                        <div className="text-xs text-stone-400">
                          {SOURCE[a.source] ?? a.source} · {fmtMoney(a.priceCents)}
                          {a.notes && ` · ${a.notes}`}
                        </div>
                      </div>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${STATUS[a.status]?.[1]}`}>
                        {STATUS[a.status]?.[0]}
                      </span>
                    </div>
                    {a.status !== "cancelled" && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {(["confirmed", "done", "no_show", "cancelled"] as const)
                          .filter((st) => st !== a.status)
                          .map((st) => (
                            <form key={st} action={setAppointmentStatusAction}>
                              <input type="hidden" name="id" value={a.id} />
                              <input type="hidden" name="status" value={st} />
                              <button className="rounded border border-stone-200 px-2 py-0.5 text-xs hover:bg-stone-50">
                                {STATUS[st][0]}
                              </button>
                            </form>
                          ))}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      <section className="card">
        <h2 className="mb-3 font-semibold">Novo agendamento</h2>
        <NewAppointment
          date={date}
          services={services.map((x) => ({ id: x.id, name: x.name }))}
          professionals={profs.map((p) => ({ id: p.id, name: p.name }))}
        />
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card">
      <div className="text-xs text-stone-500">{label}</div>
      <div className="mt-1 text-lg font-semibold">{value}</div>
    </div>
  );
}
