import { describe, it, expect, beforeAll } from "vitest";
process.env.PGLITE_DIR = "memory://";
import { getDb, type DB } from "../src/db";
import * as s from "../src/db/schema";
import {
  BookingError, addToWaitlist, bookAppointment, cancelAppointment, findSlots,
  normalizePhone, rescheduleAppointment, upsertCustomer, upcomingForCustomer,
} from "../src/lib/booking";
import { addDays, fmtTime, localDateStr, localToDate, localWeekday } from "../src/lib/time";

let db: DB;
let day: string; // próxima terça
beforeAll(async () => {
  db = await getDb();
  day = localDateStr(new Date());
  do day = addDays(day, 1); while (localWeekday(day) !== 2);
});

describe("booking", () => {
  it("normaliza telefone", () => {
    expect(normalizePhone("(51) 99916-8875")).toBe("5551999168875");
    expect(normalizePhone("+55 51 99916-8875")).toBe("5551999168875");
  });

  it("oferece horários do seed e bloqueia após agendar", async () => {
    const [svc] = await db.select().from(s.services);
    const before = await findSlots(db, { serviceId: svc.id, date: day });
    expect(before.map((x) => fmtTime(x.start))).toContain("09:00");
    const c = await upsertCustomer(db, "51999990001", "Maria");
    const appt = await bookAppointment(db, { customerId: c.id, serviceId: svc.id, start: localToDate(day, 9 * 60), source: "web" });
    expect(appt.serviceName).toBe(svc.name);
    const after = await findSlots(db, { serviceId: svc.id, date: day });
    expect(after.map((x) => fmtTime(x.start))).not.toContain("09:00");
    await expect(
      bookAppointment(db, { customerId: c.id, serviceId: svc.id, start: localToDate(day, 9 * 60), source: "web" }),
    ).rejects.toBeInstanceOf(BookingError);
    // horário fora do expediente (almoço)
    await expect(
      bookAppointment(db, { customerId: c.id, serviceId: svc.id, start: localToDate(day, 12 * 60), source: "web" }),
    ).rejects.toBeInstanceOf(BookingError);
  });

  it("remarca e cancela avisando a lista de espera", async () => {
    const [svc] = await db.select().from(s.services);
    const c = await upsertCustomer(db, "51999990002", "Joana");
    const other = await upsertCustomer(db, "51999990003", "Bia");
    const appt = await bookAppointment(db, { customerId: c.id, serviceId: svc.id, start: localToDate(day, 14 * 60), source: "whatsapp" });
    const moved = await rescheduleAppointment(db, appt.id, localToDate(day, 15 * 60), { customerId: c.id });
    expect(fmtTime(moved.startAt)).toBe("15:00");
    await addToWaitlist(db, other.id, svc.id, day);
    // outro cliente não pode cancelar
    await expect(cancelAppointment(db, appt.id, other.id)).rejects.toBeInstanceOf(BookingError);
    const r = await cancelAppointment(db, appt.id, c.id);
    expect(r.waiting.map((w) => w.name)).toEqual(["Bia"]);
    expect(await upcomingForCustomer(db, c.id)).toHaveLength(0);
  });

  it("aceita horário fora da grade (ex.: 14:40) e recusa se encostar em outro", async () => {
    const svcs = await db.select().from(s.services);
    const svc = svcs.find((x) => x.durationMin === 45)!; // escova, 45 min
    const c = await upsertCustomer(db, "51999990009", "Dora teste");
    const d = addDays(day, 1); // quarta
    const appt = await bookAppointment(db, { customerId: c.id, serviceId: svc.id, start: localToDate(d, 14 * 60 + 40), source: "admin", skipRules: true });
    expect(fmtTime(appt.startAt)).toBe("14:40");
    // 15:00 encosta no 14:40-15:25
    await expect(
      bookAppointment(db, { customerId: c.id, serviceId: svc.id, start: localToDate(d, 15 * 60), source: "admin", skipRules: true }),
    ).rejects.toBeInstanceOf(BookingError);
    // 11:40 + 45 min passa do fim do turno (12:00)
    await expect(
      bookAppointment(db, { customerId: c.id, serviceId: svc.id, start: localToDate(d, 11 * 60 + 40), source: "admin", skipRules: true }),
    ).rejects.toBeInstanceOf(BookingError);
  });

  it("respeita feriado do salão", async () => {
    const [svc] = await db.select().from(s.services);
    const holiday = addDays(day, 7);
    await db.insert(s.timeOff).values({ professionalId: null, startAt: localToDate(holiday, 0), endAt: localToDate(holiday, 24 * 60), reason: "Feriado" });
    expect(await findSlots(db, { serviceId: svc.id, date: holiday })).toHaveLength(0);
  });
});
