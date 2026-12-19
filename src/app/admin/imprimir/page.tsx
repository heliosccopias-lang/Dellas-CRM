import Link from "next/link";
import { getDb } from "@/db";
import { getSettings } from "@/lib/booking";
import { addDays, fmtDateLong, fmtDateTime } from "@/lib/time";
import { STATUS } from "../status";
import { agendaQueryString, agendaRows, fmtPhone, parseAgendaQuery } from "../agenda-query";
import { PrintButton } from "./print-button";

const pad = (n: number) => String(n).padStart(2, "0");
const hhmm = (m: number) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const money = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const ACTIVE = new Set(["booked", "confirmed", "done"]);

type Row = Awaited<ReturnType<typeof agendaRows>>["rows"][number];
type Off = Awaited<ReturnType<typeof agendaRows>>["offs"][number];

export default async function PrintAgenda({ searchParams }: PageProps<"/admin/imprimir">) {
  const q = parseAgendaQuery(await searchParams);
  const db = await getDb();
  const st = await getSettings(db);
  const { from, to, profs, rows, offs } = await agendaRows(db, q);
  const days: string[] = [];
  for (let d = from; d < to; d = addDays(d, 1)) days.push(d);
  const period =
    q.v === "semana"
      ? `Semana de ${fmtDateLong(from)} a ${fmtDateLong(addDays(to, -1))}`
      : fmtDateLong(from);
  const who = q.p.length ? profs.map((p) => p.name).join(", ") : "Todas as profissionais";
  const active = rows.filter((r) => ACTIVE.has(r.status));
  const back = `/admin?${agendaQueryString(q, { g: "geral" })}`;

  return (
    <div className="mx-auto max-w-4xl bg-white p-6 text-sm text-black print:max-w-none print:p-0">
      <div className="mb-5 flex flex-wrap items-center gap-2 print:hidden">
        <Link href={back} className="btn-ghost">← Voltar à agenda</Link>
        <div className="flex rounded-lg border border-stone-300 bg-white p-0.5">
          <Link href={`/admin/imprimir?${agendaQueryString(q, { g: "geral" })}`} className={`rounded-md px-3 py-1 ${q.g === "geral" ? "bg-brand-600 text-white" : ""}`}>Agenda geral</Link>
          <Link href={`/admin/imprimir?${agendaQueryString(q, { g: "prof" })}`} className={`rounded-md px-3 py-1 ${q.g === "prof" ? "bg-brand-600 text-white" : ""}`}>Por profissional</Link>
        </div>
        <a href={`/admin/exportar?${agendaQueryString(q)}`} className="btn-ghost">⬇ Exportar Excel</a>
        <div className="ml-auto"><PrintButton /></div>
      </div>

      <header className="mb-4 border-b-2 border-black pb-2">
        <div className="flex items-baseline justify-between gap-4">
          <h1 className="text-xl font-bold">{st.businessName} · Agenda</h1>
          <span className="text-xs">Impresso em {fmtDateTime(new Date())}</span>
        </div>
        <p className="first-letter:uppercase">
          {period} · {who} · {active.length} atendimento{active.length === 1 ? "" : "s"} · previsto {money(active.reduce((t, r) => t + r.priceCents, 0))}
        </p>
      </header>

      {q.g === "geral"
        ? days.map((d) => {
            const list = rows.filter((r) => r.date === d);
            if (q.v === "semana" && !list.length) return null;
            return (
              <section key={d} className="mb-5 break-inside-avoid">
                {q.v === "semana" && <h2 className="mb-1 text-base font-bold first-letter:uppercase">{fmtDateLong(d)}</h2>}
                <Table rows={list} offs={offs.filter((o) => o.date === d && o.professionalId === null)} showProf />
              </section>
            );
          })
        : profs.map((p, i) => {
            const list = rows.filter((r) => r.professionalId === p.id);
            return (
              <section key={p.id} className={`mb-6 ${i > 0 ? "print:break-before-page" : ""}`}>
                <h2 className="mb-1 border-b border-black text-lg font-bold">{p.name}</h2>
                {days.map((d) => {
                  const dl = list.filter((r) => r.date === d);
                  const doffs = offs.filter((o) => o.date === d && (o.professionalId === p.id || o.professionalId === null));
                  if (q.v === "semana" && !dl.length && !doffs.length) return null;
                  return (
                    <div key={d} className="mb-3 break-inside-avoid">
                      {q.v === "semana" && <h3 className="mb-1 font-semibold first-letter:uppercase">{fmtDateLong(d)}</h3>}
                      <Table rows={dl} offs={doffs} />
                    </div>
                  );
                })}
                {!list.length && q.v === "semana" && <p className="text-stone-500">Nenhum atendimento.</p>}
              </section>
            );
          })}
    </div>
  );
}

function Table({ rows, offs, showProf = false }: { rows: Row[]; offs: Off[]; showProf?: boolean }) {
  type Line = { min: number; row?: Row; off?: Off };
  const lines: Line[] = [
    ...rows.map((r) => ({ min: r.startMin, row: r })),
    ...offs.map((o) => ({ min: o.startMin, off: o })),
  ].sort((a, b) => a.min - b.min);
  if (!lines.length) return <p className="text-stone-500">Nenhum atendimento.</p>;
  return (
    <table className="w-full border-collapse text-[13px]">
      <thead>
        <tr className="border-b border-black text-left">
          <th className="w-8 py-1 pr-2">✓</th>
          <th className="py-1 pr-2">Horário</th>
          {showProf && <th className="py-1 pr-2">Profissional</th>}
          <th className="py-1 pr-2">Cliente</th>
          <th className="py-1 pr-2">WhatsApp</th>
          <th className="py-1 pr-2">Serviço</th>
          <th className="py-1 pr-2 text-right">Valor</th>
          <th className="py-1 pr-2">Status</th>
        </tr>
      </thead>
      <tbody>
        {lines.map((l, i) =>
          l.row ? (
            <tr key={`a${l.row.id}`} className={`border-b border-stone-300 align-top ${l.row.status === "cancelled" ? "text-stone-400 line-through" : ""}`}>
              <td className="py-1.5 pr-2"><span className="inline-block h-3.5 w-3.5 border border-black" /></td>
              <td className="whitespace-nowrap py-1.5 pr-2 font-semibold tabular-nums">{hhmm(l.row.startMin)}–{hhmm(l.row.endMin)}</td>
              {showProf && <td className="py-1.5 pr-2">{l.row.professionalName}</td>}
              <td className="py-1.5 pr-2">
                {l.row.customerName || "—"}
                {l.row.notes && <div className="text-xs italic">Obs.: {l.row.notes}</div>}
                {!showProf && l.row.professionalNote && (
                  <div className="mt-0.5 whitespace-pre-line text-xs">💬 Mensagem do cliente: {l.row.professionalNote}</div>
                )}
                {l.row.noShows > 0 && <div className="text-xs">⚠ {l.row.noShows} falta(s) antes</div>}
              </td>
              <td className="whitespace-nowrap py-1.5 pr-2 tabular-nums">{fmtPhone(l.row.customerPhone)}</td>
              <td className="py-1.5 pr-2">{l.row.serviceName}</td>
              <td className="whitespace-nowrap py-1.5 pr-2 text-right tabular-nums">{money(l.row.priceCents)}</td>
              <td className="py-1.5 pr-2">{STATUS[l.row.status][0]}</td>
            </tr>
          ) : (
            <tr key={`o${i}`} className="border-b border-stone-300 bg-stone-100 italic print:bg-transparent">
              <td className="py-1.5 pr-2" />
              <td className="whitespace-nowrap py-1.5 pr-2 tabular-nums">
                {l.off!.startMin === 0 && l.off!.endMin === 24 * 60 ? "Dia todo" : `${hhmm(l.off!.startMin)}–${hhmm(l.off!.endMin)}`}
              </td>
              <td colSpan={showProf ? 6 : 5} className="py-1.5 pr-2">Bloqueado: {l.off!.reason || "—"}{l.off!.professionalId === null && " (salão)"}</td>
            </tr>
          ),
        )}
      </tbody>
    </table>
  );
}
