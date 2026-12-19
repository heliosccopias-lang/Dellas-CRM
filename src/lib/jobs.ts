import { and, eq, gt, isNull, lte, inArray } from "drizzle-orm";
import type { DB } from "@/db";
import * as s from "@/db/schema";
import { appointmentDetails, getSettings } from "./booking";
import { getOrCreateConversation, logMessage } from "./conversation";
import { fmtDateTime, fmtTime, localDateStr, localMinutes, localToDate, addDays } from "./time";
import { sendTemplate, sendText } from "./whatsapp";

/** Lembretes com pedido de confirmação. Roda a cada 15 minutos. */
export async function sendReminders(db: DB, now = new Date()) {
  const st = await getSettings(db);
  const until = new Date(now.getTime() + st.reminderHours * 3600_000);
  const due = await appointmentDetails(
    db,
    and(
      inArray(s.appointments.status, ["booked"]),
      isNull(s.appointments.reminderSentAt),
      gt(s.appointments.startAt, now),
      lte(s.appointments.startAt, until),
    ),
  );
  const template = process.env.WHATSAPP_TEMPLATE_LEMBRETE;
  for (const a of due) {
    const first = a.customerName.split(" ")[0] || "tudo bem";
    const when = fmtDateTime(a.startAt);
    const text =
      `Oi, ${first}! Passando para lembrar do seu horário no ${st.businessName}: ` +
      `${a.serviceName} com ${a.professionalName}, ${when}.\n\n` +
      `Você confirma? Responda SIM, ou me diga se precisa remarcar ou cancelar.`;
    if (template) await sendTemplate(a.customerPhone, template, [first, a.serviceName, when, a.professionalName], text);
    else await sendText(a.customerPhone, text);
    const conv = await getOrCreateConversation(db, a.customerPhone);
    await logMessage(db, conv.id, "system", text);
    await db.update(s.appointments).set({ reminderSentAt: now }).where(eq(s.appointments.id, a.id));
  }
  return due.length;
}

/** Agenda do dia no WhatsApp de cada profissional, uma vez por dia. */
export async function sendDailyAgendas(db: DB, now = new Date()) {
  const st = await getSettings(db);
  const today = localDateStr(now);
  if (localMinutes(now) < st.dailyAgendaHour * 60) return 0;
  const profs = await db.select().from(s.professionals).where(eq(s.professionals.active, true));
  const template = process.env.WHATSAPP_TEMPLATE_AGENDA_DIA;
  let sent = 0;
  for (const p of profs) {
    if (!p.phone || p.lastDailyAgendaOn === today) continue;
    const list = await appointmentDetails(
      db,
      and(
        eq(s.appointments.professionalId, p.id),
        inArray(s.appointments.status, ["booked", "confirmed"]),
        gt(s.appointments.startAt, localToDate(today, 0)),
        lte(s.appointments.startAt, localToDate(addDays(today, 1), 0)),
      ),
    );
    const items = list.map(
      (a) =>
        `${fmtTime(a.startAt)} ${a.serviceName}, ${a.customerName || a.customerPhone}${a.status === "confirmed" ? " ✓" : ""}` +
        (a.professionalNote ? `\n   💬 ${a.professionalNote}` : ""),
    );
    const body = items.length ? items.join("\n") : "Nenhum horário marcado hoje.";
    const full = `Bom dia, ${p.name.split(" ")[0]}! Sua agenda de hoje:\n\n${body}`;
    if (template) await sendTemplate(p.phone, template, [p.name.split(" ")[0], items.join("; ") || "nenhum horário"], full);
    else await sendText(p.phone, full);
    await db.update(s.professionals).set({ lastDailyAgendaOn: today }).where(eq(s.professionals.id, p.id));
    sent++;
  }
  return sent;
}
