import type { DB } from "@/db";
import { loadAgenda, weekStart } from "@/lib/agenda";
import { addDays, localDateStr } from "@/lib/time";

export type AgendaQuery = { d: string; v: "dia" | "semana"; p: number[]; c: boolean; g: "geral" | "prof" };

type SP = Record<string, string | string[] | undefined>;

/** Lê os filtros da agenda da URL (?d=&v=&p=&c=&g=). */
export function parseAgendaQuery(sp: SP): AgendaQuery {
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const d = /^\d{4}-\d{2}-\d{2}$/.test(one("d")) ? one("d") : localDateStr(new Date());
  return {
    d,
    v: one("v") === "semana" ? "semana" : "dia",
    p: one("p").split(",").map(Number).filter(Boolean),
    c: one("c") === "1",
    g: one("g") === "prof" ? "prof" : "geral",
  };
}

export function agendaQueryString(q: AgendaQuery, extra: Partial<AgendaQuery> = {}) {
  const n = { ...q, ...extra };
  const u = new URLSearchParams();
  u.set("d", n.d);
  if (n.v === "semana") u.set("v", "semana");
  if (n.p.length) u.set("p", n.p.join(","));
  if (n.c) u.set("c", "1");
  if (n.g === "prof") u.set("g", "prof");
  return u.toString();
}

/** Atendimentos do período com os filtros aplicados, em ordem de dia e hora. */
export async function agendaRows(db: DB, q: AgendaQuery) {
  const from = q.v === "semana" ? weekStart(q.d) : q.d;
  const to = addDays(from, q.v === "semana" ? 7 : 1);
  const a = await loadAgenda(db, from, to);
  const profs = q.p.length ? a.profs.filter((p) => q.p.includes(p.id)) : a.profs;
  const ids = new Set(profs.map((p) => p.id));
  const names = new Map(a.profs.map((p) => [p.id, p.name]));
  const rows = a.appts
    .filter((x) => ids.has(x.professionalId) && (q.c || x.status !== "cancelled"))
    .map((x) => ({ ...x, professionalName: names.get(x.professionalId) ?? "" }))
    .sort((x, y) => x.date.localeCompare(y.date) || x.startMin - y.startMin || x.professionalName.localeCompare(y.professionalName));
  const offs = a.offs.filter((o) => o.professionalId === null || ids.has(o.professionalId));
  return { from, to, profs, rows, offs, names };
}

/** (51) 99999-9999 a partir de 5551999999999. */
export function fmtPhone(p: string) {
  const d = p.startsWith("55") ? p.slice(2) : p;
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return p;
}
