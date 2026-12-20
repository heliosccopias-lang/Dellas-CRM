import { and, eq, gt, isNull, lt } from "drizzle-orm";
import type { DB } from "@/db";
import * as s from "@/db/schema";
import type { Interval } from "./availability";
import { addDays, localToDate, localWeekday } from "./time";

type Shift = { weekday: number; startMin: number; endMin: number };
type Off = Interval & { reason: string };

export interface DayStatus {
  date: string;
  /** fechado o dia todo (feriado do salão ou ninguém trabalha) */
  closed: boolean;
  /** fechamento só em parte do expediente (ex.: fecha mais cedo) */
  partial: boolean;
  reason: string;
}

/**
 * Situação de cada dia para a página de agendamento. Função pura:
 * um dia está fechado quando ninguém trabalha nele ou quando os bloqueios
 * do salão todo cobrem o expediente inteiro.
 */
export function dayStatuses(dates: string[], shifts: Shift[], salonOffs: Off[]): DayStatus[] {
  return dates.map((date) => {
    const wd = localWeekday(date);
    const today = shifts.filter((w) => w.weekday === wd);
    if (!today.length) return { date, closed: true, partial: false, reason: "" };
    const open = localToDate(date, Math.min(...today.map((w) => w.startMin)));
    const close = localToDate(date, Math.max(...today.map((w) => w.endMin)));
    const offs = salonOffs.filter((o) => o.start < close && o.end > open).sort((a, b) => +a.start - +b.start);
    if (!offs.length) return { date, closed: false, partial: false, reason: "" };
    const reason = [...new Set(offs.map((o) => o.reason.trim()).filter(Boolean))].join(", ");
    let cursor = open;
    for (const o of offs) {
      if (o.start > cursor) break;
      if (o.end > cursor) cursor = o.end;
    }
    const closed = cursor >= close;
    return { date, closed, partial: !closed, reason };
  });
}

/** Dias de `from` até `to` (inclusive), lendo expedientes e bloqueios do salão no banco. */
export async function loadDayStatuses(db: DB, from: string, to: string): Promise<DayStatus[]> {
  const dates: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) dates.push(d);
  const shifts = await activeShifts(db);
  const offs = await db
    .select({ start: s.timeOff.startAt, end: s.timeOff.endAt, reason: s.timeOff.reason })
    .from(s.timeOff)
    .where(
      and(isNull(s.timeOff.professionalId), lt(s.timeOff.startAt, localToDate(to, 24 * 60)), gt(s.timeOff.endAt, localToDate(from, 0))),
    );
  return dayStatuses(dates, shifts, offs);
}

export async function activeShifts(db: DB): Promise<Shift[]> {
  return db
    .select({ weekday: s.workingHours.weekday, startMin: s.workingHours.startMin, endMin: s.workingHours.endMin })
    .from(s.workingHours)
    .innerJoin(s.professionals, eq(s.professionals.id, s.workingHours.professionalId))
    .where(eq(s.professionals.active, true));
}

const WD_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const h = (m: number) => `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, "0") : ""}`;

/**
 * Resumo do horário de funcionamento a partir dos expedientes,
 * ex.: "Ter a Sex, 9h às 19h · Sáb, 9h às 13h".
 */
export function openingHoursSummary(shifts: Shift[]): string {
  const order = [1, 2, 3, 4, 5, 6, 0]; // segunda primeiro
  const span = (wd: number) => {
    const t = shifts.filter((w) => w.weekday === wd);
    return t.length ? `${h(Math.min(...t.map((w) => w.startMin)))} às ${h(Math.max(...t.map((w) => w.endMin)))}` : "";
  };
  const groups: { days: number[]; text: string }[] = [];
  for (const wd of order) {
    const text = span(wd);
    if (!text) continue;
    const last = groups[groups.length - 1];
    const prev = last?.days[last.days.length - 1];
    if (last && last.text === text && order.indexOf(wd) === order.indexOf(prev!) + 1) last.days.push(wd);
    else groups.push({ days: [wd], text });
  }
  return groups
    .map((g) => {
      const a = WD_SHORT[g.days[0]];
      const b = WD_SHORT[g.days[g.days.length - 1]];
      const days = g.days.length === 1 ? a : g.days.length === 2 ? `${a} e ${b}` : `${a} a ${b}`;
      return `${days}, ${g.text}`;
    })
    .join(" · ");
}

/** Link do mapa: o configurado ou uma busca do endereço no Google Maps. */
export function mapsLink(address: string, mapsUrl: string): string {
  if (mapsUrl.trim()) return mapsUrl.trim();
  return address.trim() ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address.trim())}` : "";
}

/** "@dellas", "dellas" ou a URL completa -> URL do perfil. */
export function instagramLink(v: string): { url: string; handle: string } | null {
  const t = v.trim();
  if (!t) return null;
  const m = /instagram\.com\/([^/?#]+)/i.exec(t);
  const handle = (m ? m[1] : t).replace(/^@/, "");
  return { url: `https://instagram.com/${handle}`, handle: `@${handle}` };
}

/** WhatsApp do salão -> link wa.me (só dígitos, com 55). */
export function whatsappLink(phone: string): string {
  let d = phone.replace(/\D/g, "");
  if (!d) return "";
  if (d.length === 10 || d.length === 11) d = "55" + d;
  return `https://wa.me/${d}`;
}
