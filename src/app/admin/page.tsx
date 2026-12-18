import Link from "next/link";
import { and, gte, inArray, lt, sql } from "drizzle-orm";
import { getDb } from "@/db";
import * as s from "@/db/schema";
import { ActionForm } from "@/components/action-form";
import { appointmentDetails, getSettings, listServices } from "@/lib/booking";
import { loadAgenda, weekStart, type AgendaAppt } from "@/lib/agenda";
import { addDays, fmtDateLong, fmtMoney, fmtTime, localDateStr, localMinutes, localToDate, localWeekday } from "@/lib/time";
import { requestConfirmationsAction } from "./actions";
import { AgendaGrid } from "./agenda-grid";
import { agendaQueryString } from "./agenda-query";
import { NewAppointment } from "./new-appointment";
import { BLOCK_COLORS, SOURCE, STATUS } from "./status";

const pad = (n: number) => String(n).padStart(2, "0");
const hhmm = (m: number) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const ACTIVE = new Set(["booked", "confirmed", "done"]);

type Q = { d: string; v: "dia" | "semana"; p: number[]; c: boolean };

/** Monta o link da agenda mantendo os filtros. */
function href(q: Q, change: Partial<Q>) {
  const n = { ...q, ...change };
  const u = new URLSearchParams();
  u.set("d", n.d);
  if (n.v === "semana") u.set("v", "semana");
  if (n.p.length) u.set("p", n.p.join(","));
  if (n.c) u.set("c", "1");
  return `/admin?${u}`;
}

export default async function AgendaPage({ searchParams }: PageProps<"/admin">) {
  const sp = await searchParams;
  const now = new Date();
  const today = localDateStr(now);
  const date = typeof sp.d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.d) ? sp.d : today;
  const q: Q = {
    d: date,
    v: sp.v === "semana" ? "semana" : "dia",
    p: typeof sp.p === "string" ? sp.p.split(",").map(Number).filter(Boolean) : [],
    c: sp.c === "1",
  };
  const db = await getDb();
  const settings = await getSettings(db);
  const services = await listServices(db);

  const rangeFrom = q.v === "semana" ? weekStart(date) : date;
  const rangeTo = addDays(rangeFrom, q.v === "semana" ? 7 : 1);
  const agenda = await loadAgenda(db, rangeFrom, rangeTo);
  const profs = q.p.length ? agenda.profs.filter((p) => q.p.includes(p.id)) : agenda.profs;
  const profIds = new Set(profs.map((p) => p.id));
  const appts = agenda.appts.filter((a) => profIds.has(a.professionalId) && (q.c || a.status !== "cancelled"));

  // Próximos agendamentos (de agora em diante), para nada ficar escondido em outro dia
  const upcoming = await appointmentDetails(
    db,
    and(gte(s.appointments.startAt, now), inArray(s.appointments.status, ["booked", "confirmed"])),
  );
  const countByDay = new Map<string, number>();
  for (const a of upcoming) {
    const k = localDateStr(a.startAt);
    countByDay.set(k, (countByDay.get(k) ?? 0) + 1);
  }
  const stripDays = Array.from({ length: 14 }, (_, i) => addDays(today, i));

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

  const step = q.v === "semana" ? 7 : 1;
  const title =
    q.v === "semana"
      ? `Semana de ${rangeFrom.slice(8)}/${rangeFrom.slice(5, 7)} a ${addDays(rangeFrom, 6).slice(8)}/${addDays(rangeFrom, 6).slice(5, 7)}`
      : fmtDateLong(date);

  return (
    <div className="space-y-5">
      {/* navegação */}
      <div className="flex flex-wrap items-center gap-2">
        <Link className="btn-ghost" href={href(q, { d: addDays(date, -step) })} aria-label="Anterior">←</Link>
        <Link className="btn-ghost" href={href(q, { d: today })}>Hoje</Link>
        <Link className="btn-ghost" href={href(q, { d: addDays(date, step) })} aria-label="Próximo">→</Link>
        <h1 className="ml-2 text-xl font-semibold first-letter:uppercase">{title}</h1>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <Link href={`/admin/imprimir?${agendaQueryString({ ...q, g: q.p.length === 1 ? "prof" : "geral" })}`} className="btn-ghost">🖨 Imprimir</Link>
          <a href={`/admin/exportar?${agendaQueryString({ ...q, g: "geral" })}`} className="btn-ghost">⬇ Excel</a>
          <div className="flex rounded-lg border border-stone-300 bg-white p-0.5 text-sm">
            <Link href={href(q, { v: "dia" })} className={`rounded-md px-3 py-1 ${q.v === "dia" ? "bg-brand-600 text-white" : "hover:bg-stone-50"}`}>Dia</Link>
            <Link href={href(q, { v: "semana" })} className={`rounded-md px-3 py-1 ${q.v === "semana" ? "bg-brand-600 text-white" : "hover:bg-stone-50"}`}>Semana</Link>
          </div>
          <form className="flex gap-2" action="/admin">
            <input type="date" name="d" defaultValue={date} className="input w-auto" />
            {q.v === "semana" && <input type="hidden" name="v" value="semana" />}
            {q.p.length > 0 && <input type="hidden" name="p" value={q.p.join(",")} />}
            {q.c && <input type="hidden" name="c" value="1" />}
            <button className="btn-ghost">Ir</button>
          </form>
        </div>
      </div>

      {/* próximos 14 dias */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {stripDays.map((dd) => {
          const n = countByDay.get(dd) ?? 0;
          const on = q.v === "dia" ? dd === date : dd >= rangeFrom && dd < rangeTo;
          return (
            <Link
              key={dd}
              href={href(q, { d: dd, v: "dia" })}
              className={`flex w-16 shrink-0 flex-col items-center rounded-lg border py-1.5 text-xs ${on ? "border-brand-500 bg-brand-600 text-white" : "border-stone-200 bg-white hover:bg-stone-50"}`}
            >
              <span className="capitalize">{fmtDateLong(dd).split(",")[0].slice(0, 3)}</span>
              <span className="text-base font-semibold">{dd.slice(8)}/{dd.slice(5, 7)}</span>
              <span className={n ? "font-medium" : "opacity-50"}>{n ? `${n} hor.` : "livre"}</span>
            </Link>
          );
        })}
      </div>

      {/* filtros */}
      <div className="flex flex-wrap items-center gap-1.5 text-sm">
        <span className="mr-1 text-xs text-stone-500">Profissionais:</span>
        <Link href={href(q, { p: [] })} className={chip(!q.p.length)}>Todas</Link>
        {agenda.profs.map((p) => {
          const on = q.p.includes(p.id);
          return (
            <Link key={p.id} href={href(q, { p: on ? q.p.filter((x) => x !== p.id) : [...q.p, p.id] })} className={chip(on)}>
              {p.name}
            </Link>
          );
        })}
        <Link href={href(q, { c: !q.c })} className={`ml-auto ${chip(q.c)}`}>
          {q.c ? "✓ " : ""}Mostrar cancelados
        </Link>
      </div>

      {q.v === "dia" ? (
        <>
          <DaySummary date={date} appts={appts} nowMin={date < today ? 24 * 60 : date === today ? localMinutes(now) : -1} />
          <AgendaGrid
            date={date}
            weekday={localWeekday(date)}
            step={settings.slotStepMin || 15}
            nowMin={date === today ? localMinutes(now) : null}
            profs={profs}
            hours={agenda.hours}
            offs={agenda.offs.filter((o) => o.date === date)}
            appts={appts}
            services={services.map((x) => ({ id: x.id, name: x.name, durationMin: x.durationMin, priceCents: x.priceCents }))}
          />
        </>
      ) : (
        <WeekView q={q} from={rangeFrom} today={today} appts={appts} profNames={new Map(agenda.profs.map((p) => [p.id, p.name]))} showProf={profs.length > 1} />
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <div className="col-span-2 text-xs font-medium uppercase tracking-wide text-stone-500 md:col-span-5">Números do mês</div>
        <Stat label="Agendamentos no mês" value={String(stats.total)} />
        <Stat label="Faturamento previsto" value={fmtMoney(stats.revenue)} />
        <Stat label="Marcados pela IA" value={String(stats.byAi)} />
        <Stat label="Confirmados" value={String(stats.confirmed)} />
        <Stat label="Faltas no mês" value={`${stats.noShow} (${fmtMoney(stats.noShowValue)})`} />
      </div>

      <details className="card">
        <summary className="cursor-pointer font-semibold">
          Procurar horário livre por serviço
        </summary>
        <div className="mt-4">
          <NewAppointment
            date={date}
            services={services.map((x) => ({ id: x.id, name: x.name }))}
            professionals={agenda.profs.map((p) => ({ id: p.id, name: p.name }))}
          />
        </div>
      </details>

      <details className="card">
        <summary className="cursor-pointer font-semibold">
          Próximos agendamentos <span className="ml-1 rounded-full bg-brand-100 px-2 text-xs text-brand-700">{upcoming.length}</span>
        </summary>
        {!upcoming.length && <p className="mt-3 text-sm text-stone-400">Nenhum agendamento futuro.</p>}
        <ul className="mt-3 max-h-96 divide-y divide-stone-100 overflow-y-auto text-sm">
          {upcoming.slice(0, 100).map((a) => {
            const isNew = now.getTime() - a.createdAt.getTime() < 24 * 3600_000;
            return (
              <li key={a.id}>
                <Link href={href(q, { d: localDateStr(a.startAt), v: "dia" })} className="flex flex-wrap items-center gap-x-3 gap-y-0.5 py-2 hover:bg-brand-50/50">
                  <span className="w-32 font-medium capitalize">{fmtDateLong(localDateStr(a.startAt))} {fmtTime(a.startAt)}</span>
                  <span className="flex-1">{a.serviceName} · {a.professionalName}</span>
                  <span className="text-stone-600">{a.customerName || a.customerPhone}</span>
                  <span className="text-xs text-stone-400">{SOURCE[a.source] ?? a.source}</span>
                  {isNew && <span className="rounded-full bg-brand-600 px-2 text-xs text-white">novo</span>}
                  <span className={`rounded-full px-2 py-0.5 text-xs ${STATUS[a.status]?.[1]}`}>{STATUS[a.status]?.[0]}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </details>
    </div>
  );
}

const chip = (on: boolean) =>
  `rounded-full border px-3 py-1 ${on ? "border-brand-500 bg-brand-600 text-white" : "border-stone-300 bg-white hover:bg-stone-50"}`;

function DaySummary({ date, appts, nowMin }: { date: string; appts: AgendaAppt[]; nowMin: number }) {
  const active = appts.filter((a) => ACTIVE.has(a.status));
  const confirmed = appts.filter((a) => a.status === "confirmed" || a.status === "done").length;
  const waiting = appts.filter((a) => a.status === "booked").length;
  const noShow = appts.filter((a) => a.status === "no_show").length;
  const revenue = active.reduce((t, a) => t + a.priceCents, 0);
  // só dá para cobrar quem ainda vai ser atendido
  const toAsk = appts.filter((a) => a.status === "booked" && a.startMin > nowMin).length;
  return (
    <div className="card flex flex-wrap items-center gap-x-6 gap-y-3">
      <Mini label="Atendimentos" value={String(active.length)} />
      <Mini label="Confirmados" value={String(confirmed)} tone="text-emerald-700" />
      <Mini label="Aguardando confirmação" value={String(waiting)} tone={waiting ? "text-amber-700" : undefined} />
      {noShow > 0 && <Mini label="Faltas" value={String(noShow)} tone="text-red-700" />}
      <Mini label="Previsto no dia" value={fmtMoney(revenue)} />
      {toAsk > 0 && (
        <ActionForm action={requestConfirmationsAction} submit={`Pedir confirmação no WhatsApp (${toAsk})`} className="ml-auto [&>div]:mt-0">
          <input type="hidden" name="date" value={date} />
        </ActionForm>
      )}
    </div>
  );
}

function WeekView({
  q,
  from,
  today,
  appts,
  profNames,
  showProf,
}: {
  q: Q;
  from: string;
  today: string;
  appts: AgendaAppt[];
  profNames: Map<number, string>;
  showProf: boolean;
}) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(from, i));
  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[900px] grid-cols-7 gap-2">
        {days.map((d) => {
          const list = appts.filter((a) => a.date === d).sort((a, b) => a.startMin - b.startMin);
          const active = list.filter((a) => ACTIVE.has(a.status));
          const waiting = list.filter((a) => a.status === "booked").length;
          return (
            <div key={d} className={`card flex flex-col p-2 ${d === today ? "ring-2 ring-brand-500" : ""} ${d < today ? "opacity-75" : ""}`}>
              <Link href={href(q, { d, v: "dia" })} className="mb-2 block rounded-md px-1 py-0.5 hover:bg-brand-50">
                <div className="text-sm font-semibold capitalize">{fmtDateLong(d)}</div>
                <div className="text-xs text-stone-500">
                  {active.length ? `${active.length} at. · ${fmtMoney(active.reduce((t, a) => t + a.priceCents, 0))}` : "livre"}
                  {waiting > 0 && <span className="text-amber-700"> · {waiting} a confirmar</span>}
                </div>
              </Link>
              <ul className="space-y-1">
                {list.map((a) => (
                  <li key={a.id}>
                    <Link href={href(q, { d, v: "dia" })} className={`block rounded border-l-4 px-1.5 py-1 text-xs hover:opacity-80 ${BLOCK_COLORS[a.status]}`}>
                      <div className="font-semibold">
                        {hhmm(a.startMin)} {a.customerName || a.customerPhone}
                        {a.status === "confirmed" && " ✓"}
                      </div>
                      <div className="truncate opacity-80">
                        {a.serviceName}
                        {showProf && ` · ${profNames.get(a.professionalId) ?? ""}`}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Mini({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div>
      <div className="text-xs text-stone-500">{label}</div>
      <div className={`text-lg font-semibold ${tone ?? ""}`}>{value}</div>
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
