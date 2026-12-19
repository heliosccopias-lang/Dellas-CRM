import { and, asc, eq, gt, gte, inArray, isNull, lt, ne, or, sql } from "drizzle-orm";
import type { DB } from "@/db";
import * as s from "@/db/schema";
import { freeSlots, overlaps, type Interval } from "./availability";
import { addDays, localDateStr, localMinutes, localToDate, localWeekday } from "./time";

export class BookingError extends Error {}

/** Deixa só dígitos e garante o 55 do Brasil. */
export function normalizePhone(raw: string): string {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("0")) d = d.replace(/^0+/, "");
  if (d.length === 10 || d.length === 11) d = "55" + d;
  return d;
}

export async function getSettings(db: DB) {
  const [row] = await db.select().from(s.settings).where(eq(s.settings.id, 1));
  return row;
}

export async function listServices(db: DB, onlyActive = true) {
  return db
    .select()
    .from(s.services)
    .where(onlyActive ? eq(s.services.active, true) : undefined)
    .orderBy(asc(s.services.name));
}

export async function professionalsForService(db: DB, serviceId: number) {
  return db
    .select({ id: s.professionals.id, name: s.professionals.name })
    .from(s.professionals)
    .innerJoin(s.professionalServices, eq(s.professionalServices.professionalId, s.professionals.id))
    .where(and(eq(s.professionalServices.serviceId, serviceId), eq(s.professionals.active, true)))
    .orderBy(asc(s.professionals.name));
}

const ACTIVE_STATUSES: s.AppointmentStatus[] = ["booked", "confirmed", "done"];

async function busyFor(db: DB, professionalId: number, from: Date, to: Date, ignoreAppointmentId?: number) {
  const appts = await db
    .select({ start: s.appointments.startAt, end: s.appointments.endAt })
    .from(s.appointments)
    .where(
      and(
        eq(s.appointments.professionalId, professionalId),
        inArray(s.appointments.status, ACTIVE_STATUSES),
        lt(s.appointments.startAt, to),
        gt(s.appointments.endAt, from),
        ignoreAppointmentId ? ne(s.appointments.id, ignoreAppointmentId) : undefined,
      ),
    );
  const offs = await db
    .select({ start: s.timeOff.startAt, end: s.timeOff.endAt })
    .from(s.timeOff)
    .where(
      and(
        or(eq(s.timeOff.professionalId, professionalId), isNull(s.timeOff.professionalId)),
        lt(s.timeOff.startAt, to),
        gt(s.timeOff.endAt, from),
      ),
    );
  return [...appts, ...offs] as Interval[];
}

export interface Slot {
  professionalId: number;
  professionalName: string;
  start: Date;
}

export async function findSlots(
  db: DB,
  opts: {
    serviceId: number;
    date: string;
    professionalId?: number;
    ignoreAppointmentId?: number;
    now?: Date;
    /** painel: ignora antecedência mínima, limite de dias e datas passadas */
    ignoreLimits?: boolean;
    /** confere só este horário exato, mesmo fora da grade de intervalos (ex.: 14:40) */
    at?: Date;
  },
): Promise<Slot[]> {
  const settings = await getSettings(db);
  const [service] = await db.select().from(s.services).where(eq(s.services.id, opts.serviceId));
  if (!service || !service.active) throw new BookingError("Serviço não encontrado.");
  const now = opts.now ?? new Date();
  const today = localDateStr(now);
  if (!opts.ignoreLimits && opts.date < today) return [];
  if (!opts.ignoreLimits && opts.date > addDays(today, settings.maxDaysAhead)) {
    throw new BookingError(`A agenda abre só até ${settings.maxDaysAhead} dias à frente.`);
  }
  let profs = await professionalsForService(db, service.id);
  if (opts.professionalId) profs = profs.filter((p) => p.id === opts.professionalId);

  const dayStart = localToDate(opts.date, 0);
  const dayEnd = localToDate(opts.date, 24 * 60);
  const notBefore = opts.ignoreLimits ? new Date(0) : new Date(now.getTime() + settings.minAdvanceMin * 60_000);
  const out: Slot[] = [];
  for (const p of profs) {
    const working = await db
      .select()
      .from(s.workingHours)
      .where(eq(s.workingHours.professionalId, p.id));
    const busy = await busyFor(db, p.id, dayStart, dayEnd, opts.ignoreAppointmentId);
    if (opts.at) {
      const startMin = localMinutes(opts.at);
      const wd = localWeekday(opts.date);
      const slot = { start: opts.at, end: new Date(opts.at.getTime() + service.durationMin * 60_000) };
      const inShift = working.some((w) => w.weekday === wd && w.startMin <= startMin && startMin + service.durationMin <= w.endMin);
      if (inShift && opts.at >= notBefore && !busy.some((b) => overlaps(slot, b))) {
        out.push({ professionalId: p.id, professionalName: p.name, start: opts.at });
      }
      continue;
    }
    for (const start of freeSlots({
      date: opts.date,
      durationMin: service.durationMin,
      stepMin: settings.slotStepMin,
      working,
      busy,
      notBefore,
    })) {
      out.push({ professionalId: p.id, professionalName: p.name, start });
    }
  }
  return out.sort((a, b) => a.start.getTime() - b.start.getTime());
}

export async function upsertCustomer(db: DB, phoneRaw: string, name?: string) {
  const phone = normalizePhone(phoneRaw);
  if (phone.length < 12) throw new BookingError("Telefone inválido.");
  const [found] = await db.select().from(s.customers).where(eq(s.customers.phone, phone));
  if (found) {
    if (name && name.trim() && !found.name) {
      const [u] = await db
        .update(s.customers)
        .set({ name: name.trim() })
        .where(eq(s.customers.id, found.id))
        .returning();
      return u;
    }
    return found;
  }
  const [created] = await db
    .insert(s.customers)
    .values({ phone, name: (name ?? "").trim() })
    .returning();
  return created;
}

async function lockProfessional(tx: DB, professionalId: number) {
  await tx.execute(sql`select id from professionals where id = ${professionalId} for update`);
}

/** Agenda conferindo de novo, dentro de uma transação, se o horário continua livre. */
export async function bookAppointment(
  db: DB,
  input: {
    customerId: number;
    serviceId: number;
    start: Date;
    professionalId?: number;
    source: "whatsapp" | "web" | "admin";
    notes?: string;
    /** recado do cliente só para a profissional */
    professionalNote?: string;
    skipRules?: boolean; // painel: permite encaixe fora das regras de antecedência
  },
) {
  const [service] = await db.select().from(s.services).where(eq(s.services.id, input.serviceId));
  if (!service) throw new BookingError("Serviço não encontrado.");
  const date = localDateStr(input.start);
  const slots = await findSlots(db, {
    serviceId: service.id,
    date,
    professionalId: input.professionalId,
    ignoreLimits: input.skipRules,
    at: input.start,
  });
  const match = slots.find((x) => x.start.getTime() === input.start.getTime());
  if (!match) {
    throw new BookingError(
      input.skipRules
        ? "Horário ocupado ou fora do expediente do profissional (confira em Profissionais)."
        : "Esse horário não está mais disponível.",
    );
  }

  return db.transaction(async (tx) => {
    await lockProfessional(tx as unknown as DB, match.professionalId);
    const end = new Date(input.start.getTime() + service.durationMin * 60_000);
    const clash = await busyFor(tx as unknown as DB, match.professionalId, input.start, end);
    if (clash.length) throw new BookingError("Esse horário acabou de ser ocupado.");
    const [appt] = await tx
      .insert(s.appointments)
      .values({
        customerId: input.customerId,
        professionalId: match.professionalId,
        serviceId: service.id,
        startAt: input.start,
        endAt: end,
        source: input.source,
        priceCents: service.priceCents,
        notes: input.notes ?? "",
        professionalNote: input.professionalNote ?? "",
      })
      .returning();
    return { ...appt, professionalName: match.professionalName, serviceName: service.name };
  });
}

export async function appointmentDetails(db: DB, where: ReturnType<typeof and>) {
  return db
    .select({
      id: s.appointments.id,
      startAt: s.appointments.startAt,
      endAt: s.appointments.endAt,
      status: s.appointments.status,
      source: s.appointments.source,
      priceCents: s.appointments.priceCents,
      notes: s.appointments.notes,
      professionalNote: s.appointments.professionalNote,
      serviceId: s.appointments.serviceId,
      serviceName: s.services.name,
      professionalId: s.appointments.professionalId,
      professionalName: s.professionals.name,
      customerId: s.appointments.customerId,
      customerName: s.customers.name,
      customerPhone: s.customers.phone,
      reminderSentAt: s.appointments.reminderSentAt,
      createdAt: s.appointments.createdAt,
    })
    .from(s.appointments)
    .innerJoin(s.services, eq(s.services.id, s.appointments.serviceId))
    .innerJoin(s.professionals, eq(s.professionals.id, s.appointments.professionalId))
    .innerJoin(s.customers, eq(s.customers.id, s.appointments.customerId))
    .where(where)
    .orderBy(asc(s.appointments.startAt));
}

export async function upcomingForCustomer(db: DB, customerId: number, now = new Date()) {
  return appointmentDetails(
    db,
    and(
      eq(s.appointments.customerId, customerId),
      inArray(s.appointments.status, ["booked", "confirmed"]),
      gte(s.appointments.startAt, now),
    ),
  );
}

/** Cancela e devolve a lista de espera daquele dia/serviço para avisar. */
export async function cancelAppointment(db: DB, id: number, customerId?: number) {
  const [appt] = await db
    .update(s.appointments)
    .set({ status: "cancelled" })
    .where(
      and(
        eq(s.appointments.id, id),
        customerId ? eq(s.appointments.customerId, customerId) : undefined,
        inArray(s.appointments.status, ["booked", "confirmed"]),
      ),
    )
    .returning();
  if (!appt) throw new BookingError("Agendamento não encontrado ou já cancelado.");
  const date = localDateStr(appt.startAt);
  const waiting = await db
    .select({ id: s.waitlist.id, phone: s.customers.phone, name: s.customers.name, serviceName: s.services.name })
    .from(s.waitlist)
    .innerJoin(s.customers, eq(s.customers.id, s.waitlist.customerId))
    .innerJoin(s.services, eq(s.services.id, s.waitlist.serviceId))
    .where(
      and(
        eq(s.waitlist.serviceId, appt.serviceId),
        eq(s.waitlist.date, date),
        isNull(s.waitlist.notifiedAt),
        ne(s.waitlist.customerId, appt.customerId),
      ),
    )
    .orderBy(asc(s.waitlist.createdAt));
  if (waiting.length) {
    await db
      .update(s.waitlist)
      .set({ notifiedAt: new Date() })
      .where(inArray(s.waitlist.id, waiting.map((w) => w.id)));
  }
  return { appointment: appt, date, waiting };
}

export async function rescheduleAppointment(
  db: DB,
  id: number,
  newStart: Date,
  opts: { customerId?: number; professionalId?: number; skipRules?: boolean } = {},
) {
  const [appt] = await db
    .select()
    .from(s.appointments)
    .where(
      and(
        eq(s.appointments.id, id),
        opts.customerId ? eq(s.appointments.customerId, opts.customerId) : undefined,
        inArray(s.appointments.status, ["booked", "confirmed"]),
      ),
    );
  if (!appt) throw new BookingError("Agendamento não encontrado.");
  const slots = await findSlots(db, {
    serviceId: appt.serviceId,
    date: localDateStr(newStart),
    professionalId: opts.professionalId ?? appt.professionalId,
    ignoreAppointmentId: appt.id,
    ignoreLimits: opts.skipRules,
    at: newStart,
  });
  const match = slots.find((x) => x.start.getTime() === newStart.getTime());
  if (!match) {
    throw new BookingError(
      opts.skipRules
        ? "Horário ocupado ou fora do expediente do profissional (confira em Profissionais)."
        : "Esse horário não está disponível.",
    );
  }
  const dur = appt.endAt.getTime() - appt.startAt.getTime();
  return db.transaction(async (tx) => {
    await lockProfessional(tx as unknown as DB, match.professionalId);
    const end = new Date(newStart.getTime() + dur);
    const clash = await busyFor(tx as unknown as DB, match.professionalId, newStart, end, appt.id);
    if (clash.length) throw new BookingError("Esse horário acabou de ser ocupado.");
    const [u] = await tx
      .update(s.appointments)
      .set({
        startAt: newStart,
        endAt: end,
        professionalId: match.professionalId,
        status: "booked",
        reminderSentAt: null,
      })
      .where(eq(s.appointments.id, appt.id))
      .returning();
    const [svc] = await tx.select({ name: s.services.name }).from(s.services).where(eq(s.services.id, u.serviceId));
    return { ...u, professionalName: match.professionalName, serviceName: svc?.name ?? "" };
  });
}

export async function confirmAppointment(db: DB, id: number, customerId?: number) {
  const [u] = await db
    .update(s.appointments)
    .set({ status: "confirmed" })
    .where(
      and(
        eq(s.appointments.id, id),
        customerId ? eq(s.appointments.customerId, customerId) : undefined,
        inArray(s.appointments.status, ["booked", "confirmed"]),
      ),
    )
    .returning();
  if (!u) throw new BookingError("Agendamento não encontrado.");
  return u;
}

export async function addToWaitlist(db: DB, customerId: number, serviceId: number, date: string) {
  const [row] = await db.insert(s.waitlist).values({ customerId, serviceId, date }).returning();
  return row;
}

/** Quantas faltas o cliente já teve (usado para avisar a equipe). */
export async function noShowCount(db: DB, customerId: number) {
  const [r] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(s.appointments)
    .where(and(eq(s.appointments.customerId, customerId), eq(s.appointments.status, "no_show")));
  return r?.n ?? 0;
}

