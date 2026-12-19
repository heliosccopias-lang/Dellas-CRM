import { cookies } from "next/headers";
import { getDb } from "@/db";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";
import { fmtDateLong } from "@/lib/time";
import { STATUS, SOURCE } from "../status";
import { agendaRows, fmtPhone, parseAgendaQuery } from "../agenda-query";

const pad = (n: number) => String(n).padStart(2, "0");
const hhmm = (m: number) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const cell = (v: string | number) => {
  const s = String(v);
  return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Planilha (CSV para Excel, separada por ponto e vírgula) da agenda com os filtros da tela. */
export async function GET(req: Request) {
  if (!(await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value))) {
    return new Response("Faça login no painel.", { status: 401 });
  }
  const q = parseAgendaQuery(Object.fromEntries(new URL(req.url).searchParams));
  const { from, rows } = await agendaRows(await getDb(), q);
  const sorted = q.g === "prof" ? [...rows].sort((a, b) => a.professionalName.localeCompare(b.professionalName) || a.date.localeCompare(b.date) || a.startMin - b.startMin) : rows;
  // A mensagem do cliente para a profissional só sai na planilha por profissional.
  const withNote = q.g === "prof";
  const head = ["Data", "Dia", "Início", "Fim", "Profissional", "Cliente", "WhatsApp", "Serviço", "Valor (R$)", "Status", "Origem", "Observação", ...(withNote ? ["Mensagem para a profissional"] : [])];
  const lines = sorted.map((r) => [
    `${r.date.slice(8)}/${r.date.slice(5, 7)}/${r.date.slice(0, 4)}`,
    fmtDateLong(r.date).split(",")[0],
    hhmm(r.startMin),
    hhmm(r.endMin),
    r.professionalName,
    r.customerName,
    fmtPhone(r.customerPhone),
    r.serviceName,
    (r.priceCents / 100).toFixed(2).replace(".", ","),
    STATUS[r.status][0],
    SOURCE[r.source] ?? r.source,
    r.notes,
    ...(withNote ? [r.professionalNote] : []),
  ]);
  const csv = "\uFEFF" + [head, ...lines].map((l) => l.map(cell).join(";")).join("\r\n");
  const name = `agenda-${q.v === "semana" ? `semana-${from}` : from}.csv`;
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${name}"`,
      "cache-control": "no-store",
    },
  });
}
