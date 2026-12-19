import { and, asc, eq, gt, inArray, isNull, lt, or, sql } from "drizzle-orm";
import type { DB } from "@/db";
import * as s from "@/db/schema";
import { appointmentDetails } from "./booking";
import { addDays, localDateStr, localMinutes, localToDate, localWeekday } from "./time";

export type AgendaAppt = {
  id: number;
  professionalId: number;
  date: string;
  startMin: number;
  endMin: number;
  status: s.AppointmentStatus;
  source: string;
  priceCents: number;
  notes: string;
  /** recado do cliente só para a profissional */
  professionalNote: string;
  serviceId: number;
  serviceName: string;
  customerId: number;
  customerName: string;
  customerPhone: string;
  /** faltas anteriores do cliente */
  noShows: number;
  createdAtMs: number;
};

export type AgendaOff = { id: number; professionalId: number | null; date: string; startMin: number; endMin: number; reason: string };
export type AgendaProf = { id: number; name: string; serviceIds: number[] };
export type AgendaHours = { professionalId: number; weekday: number; startMin: number; endMin: number };

/** Tudo o que a agenda precisa de um intervalo de dias [from, to). */
export async function loadAgenda(db: DB, from: string, to: string) {
  const start = localToDate(from, 0);
  const end = localToDate(to, 0);

  const raw = await appointmentDetails(db, and(gt(s.appointments.endAt, start), lt(s.appointments.startAt, end)));

  const allProfs = await db.select().from(s.professionals).orderBy(asc(s.professionals.name));
  const links = await db.select().from(s.professionalServices);
  const profs: AgendaProf[] = allProfs
    .filter((p) => p.active || raw.some((a) => a.professionalId === p.id))
    .map((p) => ({ id: p.id, name: p.name, serviceIds: links.filter((l) => l.professionalId === p.id).map((l) => l.serviceId) }));

  const hours: AgendaHours[] = profs.length
    ? await db
        .select({
          professionalId: s.workingHours.professionalId,
          weekday: s.workingHours.weekday,
          startMin: s.workingHours.startMin,
          endMin: s.workingHours.endMin,
        })
        .from(s.workingHours)
        .where(inArray(s.workingHours.professionalId, profs.map((p) => p.id)))
    : [];

  const offRows = await db
    .select()
    .from(s.timeOff)
    .where(
      and(
        lt(s.timeOff.startAt, end),
        gt(s.timeOff.endAt, start),
        or(isNull(s.timeOff.professionalId), inArray(s.timeOff.professionalId, profs.length ? profs.map((p) => p.id) : [0])),
      ),
    );
  // Folgas de vários dias viram um pedaço por dia, já recortado no horário do dia.
  const offs: AgendaOff[] = [];
  for (const o of offRows) {
    for (let d = from; d < to; d = addDays(d, 1)) {
      const ds = localToDate(d, 0);
      const de = localToDate(addDays(d, 1), 0);
      if (o.startAt >= de || o.endAt <= ds) continue;
      offs.push({
        id: o.id,
        professionalId: o.professionalId,
        date: d,
        startMin: o.startAt <= ds ? 0 : localMinutes(o.startAt),
        endMin: o.endAt >= de ? 24 * 60 : localMinutes(o.endAt),
        reason: o.reason,
      });
    }
  }

  const customerIds = [...new Set(raw.map((a) => a.customerId))];
  const noShowRows = customerIds.length
    ? await db
        .select({ customerId: s.appointments.customerId, n: sql<number>`count(*)::int` })
        .from(s.appointments)
        .where(and(inArray(s.appointments.customerId, customerIds), eq(s.appointments.status, "no_show")))
        .groupBy(s.appointments.customerId)
    : [];
  const noShows = new Map(noShowRows.map((r) => [r.customerId, r.n]));

  const appts: AgendaAppt[] = raw.map((a) => {
    const date = localDateStr(a.startAt);
    const startMin = localMinutes(a.startAt);
    const sameDay = localDateStr(a.endAt) === date;
    return {
      id: a.id,
      professionalId: a.professionalId,
      date,
      startMin,
      endMin: sameDay ? Math.max(localMinutes(a.endAt), startMin + 5) : 24 * 60,
      status: a.status,
      source: a.source,
      priceCents: a.priceCents,
      notes: a.notes,
      professionalNote: a.professionalNote,
      serviceId: a.serviceId,
      serviceName: a.serviceName,
      customerId: a.customerId,
      customerName: a.customerName,
      customerPhone: a.customerPhone,
      noShows: noShows.get(a.customerId) ?? 0,
      createdAtMs: a.createdAt.getTime(),
    };
  });

  return { profs, hours, offs, appts };
}

/** Segunda-feira da semana da data. */
export function weekStart(date: string) {
  const wd = localWeekday(date);
  return addDays(date, wd === 0 ? -6 : 1 - wd);
}
