import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { BookingError, bookAppointment, getSettings, upsertCustomer } from "@/lib/booking";
import { sendToCustomer } from "@/lib/conversation";
import { fmtDateTime, fmtTime, localIso, parseLocalDateTime } from "@/lib/time";

const Body = z.object({
  serviceId: z.number().int(),
  professionalId: z.number().int().optional(),
  start: z.string(),
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(10).max(20),
  message: z.string().trim().max(500).optional(),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Preencha nome e WhatsApp." }, { status: 400 });
  const b = parsed.data;
  const start = parseLocalDateTime(b.start);
  if (!start) return NextResponse.json({ error: "Horário inválido." }, { status: 400 });
  try {
    const db = await getDb();
    const customer = await upsertCustomer(db, b.phone, b.name);
    const appt = await bookAppointment(db, {
      customerId: customer.id,
      serviceId: b.serviceId,
      professionalId: b.professionalId,
      start,
      source: "web",
      professionalNote: b.message ?? "",
    });
    const when = fmtDateTime(appt.startAt);
    const st = await getSettings(db);
    const where = st.address ? `\nEndereço: ${st.address}` : "";
    await sendToCustomer(
      db,
      customer.phone,
      `Oi, ${b.name.split(" ")[0]}! Seu horário está marcado: ${appt.serviceName} com ${appt.professionalName}, ${when} (até ${fmtTime(appt.endAt)}).${where}\nSe precisar remarcar ou cancelar, é só responder aqui.`,
      "system",
    ).catch((e) => console.error("[book] confirmação não enviada", e));
    return NextResponse.json({ ok: true, appointment: { id: appt.id, when, start: localIso(appt.startAt), end: localIso(appt.endAt), service: appt.serviceName, professional: appt.professionalName } });
  } catch (e) {
    if (e instanceof BookingError) return NextResponse.json({ error: e.message }, { status: 409 });
    throw e;
  }
}
