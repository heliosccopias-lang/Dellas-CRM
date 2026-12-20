"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, gte, inArray, lt } from "drizzle-orm";
import { getDb } from "@/db";
import * as s from "@/db/schema";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";
import {
  BookingError,
  appointmentDetails,
  bookAppointment,
  cancelAppointment,
  findSlots,
  getSettings,
  rescheduleAppointment,
  upsertCustomer,
} from "@/lib/booking";
import { handleIncoming, sendToCustomer, staffReply } from "@/lib/conversation";
import { addDays, fmtDateLong, fmtTime, localIso, localToDate, parseHHMM, parseLocalDateTime } from "@/lib/time";

async function requireAdmin() {
  const jar = await cookies();
  if (!(await verifySessionToken(jar.get(SESSION_COOKIE)?.value))) redirect("/login");
  return getDb();
}

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (f: FormData, k: string) => Number(str(f, k).replace(",", "."));
const cents = (f: FormData, k: string) => Math.round(num(f, k) * 100) || 0;

export type ActionState = { error?: string; ok?: string } | undefined;

// ---------- Agenda ----------

/** Horários livres de todos os profissionais do serviço no dia (painel ignora antecedência e limite de dias). */
export async function adminSlotsAction(serviceId: number, date: string) {
  const db = await requireAdmin();
  if (!serviceId || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return [];
  try {
    const slots = await findSlots(db, { serviceId, date, ignoreLimits: true });
    return slots.map((x) => ({
      professionalId: x.professionalId,
      professionalName: x.professionalName,
      start: localIso(x.start),
      label: fmtTime(x.start),
    }));
  } catch (e) {
    if (e instanceof BookingError) return [];
    throw e;
  }
}

export async function createAppointmentAction(_: ActionState, f: FormData): Promise<ActionState> {
  const db = await requireAdmin();
  if (!str(f, "time")) return { error: "Escolha um horário na tabela." };
  const start = parseLocalDateTime(`${str(f, "date")}T${str(f, "time")}`);
  if (!start) return { error: "Data ou hora inválida." };
  try {
    const customer = await upsertCustomer(db, str(f, "phone"), str(f, "name"));
    const appt = await bookAppointment(db, {
      customerId: customer.id,
      serviceId: num(f, "serviceId"),
      professionalId: num(f, "professionalId") || undefined,
      start,
      source: "admin",
      notes: str(f, "notes"),
      skipRules: true,
    });
    if (f.get("notify") === "on") {
      await sendToCustomer(
        db,
        customer.phone,
        `Oi${customer.name ? `, ${customer.name.split(" ")[0]}` : ""}! Seu horário está marcado: ${appt.serviceName} com ${appt.professionalName}, ${fmtDateLong(str(f, "date"))} às ${str(f, "time")}.`,
        "staff",
      );
    }
  } catch (e) {
    if (e instanceof BookingError) return { error: e.message };
    throw e;
  }
  revalidatePath("/admin");
  return { ok: "Agendamento criado." };
}

export async function setAppointmentStatusAction(f: FormData) {
  const db = await requireAdmin();
  const id = num(f, "id");
  const status = str(f, "status") as s.AppointmentStatus;
  if (!s.APPOINTMENT_STATUSES.includes(status)) return;
  if (status === "cancelled") {
    const r = await cancelAppointment(db, id).catch(() => null);
    if (r) {
      for (const w of r.waiting) {
        await sendToCustomer(
          db,
          w.phone,
          `Oi${w.name ? `, ${w.name}` : ""}! Abriu uma vaga para ${w.serviceName} em ${fmtDateLong(r.date)}. Quer que eu veja os horários para você?`,
          "system",
        );
      }
    }
  } else {
    await db.update(s.appointments).set({ status }).where(eq(s.appointments.id, id));
  }
  revalidatePath("/admin");
}

/** Remarca (novo dia, hora e/ou profissional). No painel vale encaixe fora da grade de horários. */
export async function rescheduleAppointmentAction(_: ActionState, f: FormData): Promise<ActionState> {
  const db = await requireAdmin();
  const date = str(f, "date");
  const time = str(f, "time");
  const start = parseLocalDateTime(`${date}T${time}`);
  if (!start) return { error: "Informe data e hora." };
  try {
    const u = await rescheduleAppointment(db, num(f, "id"), start, {
      professionalId: num(f, "professionalId") || undefined,
      skipRules: true,
    });
    if (f.get("notify") === "on") {
      const [c] = await db.select().from(s.customers).where(eq(s.customers.id, u.customerId));
      if (c) {
        await sendToCustomer(
          db,
          c.phone,
          `Oi${c.name ? `, ${c.name.split(" ")[0]}` : ""}! Seu horário foi remarcado: ${u.serviceName} com ${u.professionalName}, ${fmtDateLong(date)} às ${time}.`,
          "staff",
        );
      }
    }
  } catch (e) {
    if (e instanceof BookingError) return { error: e.message };
    throw e;
  }
  revalidatePath("/admin");
  return { ok: "Remarcado." };
}

/** Bloqueia um horário de um profissional (almoço, compromisso, folga) direto da agenda. */
export async function blockTimeAction(_: ActionState, f: FormData): Promise<ActionState> {
  const db = await requireAdmin();
  const date = str(f, "date");
  const a = parseHHMM(str(f, "startTime"));
  const b = parseHHMM(str(f, "endTime"));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || a == null || b == null) return { error: "Informe o horário." };
  if (b <= a) return { error: "O fim precisa ser depois do início." };
  const profId = num(f, "professionalId") || null;
  await db.insert(s.timeOff).values({
    professionalId: profId,
    startAt: localToDate(date, a),
    endAt: localToDate(date, b),
    reason: str(f, "reason") || "Bloqueado",
  });
  revalidatePath("/admin");
  revalidatePath("/admin/profissionais", "layout");
  return { ok: "Horário bloqueado." };
}

/** Manda pelo WhatsApp o pedido de confirmação para quem ainda não confirmou no dia. */
export async function requestConfirmationsAction(_: ActionState, f: FormData): Promise<ActionState> {
  const db = await requireAdmin();
  const date = str(f, "date");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "Data inválida." };
  const st = await getSettings(db);
  const list = await appointmentDetails(
    db,
    and(
      eq(s.appointments.status, "booked"),
      gte(s.appointments.startAt, new Date()),
      gte(s.appointments.startAt, localToDate(date, 0)),
      lt(s.appointments.startAt, localToDate(addDays(date, 1), 0)),
    ),
  );
  const sent: number[] = [];
  for (const a of list) {
    const first = a.customerName.split(" ")[0] || "tudo bem";
    try {
      await sendToCustomer(
        db,
        a.customerPhone,
        `Oi, ${first}! Passando para confirmar seu horário no ${st.businessName}: ${a.serviceName} com ${a.professionalName}, ${fmtDateLong(date)} às ${fmtTime(a.startAt)}.\n\nVocê confirma? Responda SIM, ou me diga se precisa remarcar ou cancelar.`,
        "system",
      );
      sent.push(a.id);
    } catch (e) {
      console.error("[pedir-confirmacao]", a.customerPhone, e);
    }
  }
  if (sent.length) {
    await db.update(s.appointments).set({ reminderSentAt: new Date() }).where(inArray(s.appointments.id, sent));
  }
  revalidatePath("/admin");
  if (!list.length) return { ok: "Ninguém para cobrar: todos já confirmaram ou o horário já passou." };
  const failed = list.length - sent.length;
  if (!sent.length) return { error: "Não consegui enviar pelo WhatsApp. Confira a conexão em Configurações." };
  return {
    ok: `Pedido enviado para ${sent.length} cliente${sent.length > 1 ? "s" : ""}.${failed ? ` ${failed} falharam.` : ""}`,
  };
}

// ---------- Serviços ----------

export async function saveServiceAction(_: ActionState, f: FormData): Promise<ActionState> {
  const db = await requireAdmin();
  const id = num(f, "id");
  const values = {
    name: str(f, "name"),
    durationMin: Math.max(5, num(f, "durationMin") || 30),
    priceCents: cents(f, "price"),
    priceFrom: f.get("priceFrom") === "on",
    description: str(f, "description"),
    category: str(f, "category"),
    active: f.get("active") === "on",
  };
  if (!values.name) return { error: "Informe o nome." };
  if (id) await db.update(s.services).set(values).where(eq(s.services.id, id));
  else {
    const [svc] = await db.insert(s.services).values(values).returning();
    // Por padrão, todos os profissionais ativos fazem o serviço novo
    const profs = await db.select().from(s.professionals).where(eq(s.professionals.active, true));
    if (profs.length)
      await db.insert(s.professionalServices).values(profs.map((p) => ({ professionalId: p.id, serviceId: svc.id })));
  }
  revalidatePath("/admin/servicos");
  return { ok: id ? "Salvo." : "Serviço adicionado." };
}

/** Exclui o serviço. Se já tem histórico de agendamentos, só desativa. */
export async function deleteServiceAction(_: ActionState, f: FormData): Promise<ActionState> {
  const db = await requireAdmin();
  const id = num(f, "id");
  const [used] = await db.select({ id: s.appointments.id }).from(s.appointments).where(eq(s.appointments.serviceId, id)).limit(1);
  const [waiting] = await db.select({ id: s.waitlist.id }).from(s.waitlist).where(eq(s.waitlist.serviceId, id)).limit(1);
  if (used || waiting) {
    await db.update(s.services).set({ active: false }).where(eq(s.services.id, id));
    revalidatePath("/admin/servicos");
    return { ok: "Tem agendamentos no histórico, então foi desativado (não aparece mais para agendar)." };
  }
  await db.delete(s.services).where(eq(s.services.id, id));
  revalidatePath("/admin/servicos");
  return { ok: "Excluído." };
}

// ---------- Profissionais ----------

export async function saveProfessionalAction(_: ActionState, f: FormData): Promise<ActionState> {
  const db = await requireAdmin();
  const id = num(f, "id");
  const values = { name: str(f, "name"), phone: str(f, "phone").replace(/\D/g, ""), active: f.get("active") !== "off" };
  if (!values.name) return { error: "Informe o nome." };
  let profId = id;
  if (id) await db.update(s.professionals).set(values).where(eq(s.professionals.id, id));
  else [{ id: profId }] = await db.insert(s.professionals).values(values).returning({ id: s.professionals.id });

  if (f.has("servicesForm")) {
    const chosen = f.getAll("serviceIds").map(Number).filter(Boolean);
    await db.delete(s.professionalServices).where(eq(s.professionalServices.professionalId, profId));
    if (chosen.length)
      await db.insert(s.professionalServices).values(chosen.map((serviceId) => ({ professionalId: profId, serviceId })));
  }
  revalidatePath("/admin", "layout");
  if (!id) redirect(`/admin/profissionais/${profId}`);
  return { ok: "Salvo." };
}

/** Exclui o profissional. Se já tem agendamentos no histórico, só desativa. */
export async function deleteProfessionalAction(_: ActionState, f: FormData): Promise<ActionState> {
  const db = await requireAdmin();
  const id = num(f, "id");
  const [used] = await db.select({ id: s.appointments.id }).from(s.appointments).where(eq(s.appointments.professionalId, id)).limit(1);
  if (used) {
    await db.update(s.professionals).set({ active: false }).where(eq(s.professionals.id, id));
    revalidatePath("/admin", "layout");
    return { ok: "Tem agendamentos no histórico, então foi desativado (não aparece mais para agendar)." };
  }
  await db.delete(s.professionals).where(eq(s.professionals.id, id));
  revalidatePath("/admin", "layout");
  redirect("/admin/profissionais");
}

/** Recebe linhas "weekday-N" com texto tipo "09:00-12:00, 13:00-19:00". */
export async function saveHoursAction(_: ActionState, f: FormData): Promise<ActionState> {
  const db = await requireAdmin();
  const profId = num(f, "professionalId");
  const rows: { professionalId: number; weekday: number; startMin: number; endMin: number }[] = [];
  for (let wd = 0; wd < 7; wd++) {
    const txt = str(f, `weekday-${wd}`);
    if (!txt) continue;
    for (const part of txt.split(/[,;]/)) {
      const [a, b] = part.split("-").map((x) => parseHHMM(x ?? ""));
      if (a == null || b == null || b <= a) return { error: `Horário inválido: "${part.trim()}". Use 09:00-12:00.` };
      rows.push({ professionalId: profId, weekday: wd, startMin: a, endMin: b });
    }
  }
  await db.delete(s.workingHours).where(eq(s.workingHours.professionalId, profId));
  if (rows.length) await db.insert(s.workingHours).values(rows);
  revalidatePath(`/admin/profissionais/${profId}`);
  return { ok: "Horários salvos." };
}

export async function addTimeOffAction(_: ActionState, f: FormData): Promise<ActionState> {
  const db = await requireAdmin();
  const profId = num(f, "professionalId") || null;
  const from = str(f, "from");
  const to = str(f, "to") || from;
  const startT = parseHHMM(str(f, "startTime") || "00:00") ?? 0;
  const endT = parseHHMM(str(f, "endTime") || "24:00") ?? 24 * 60;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) return { error: "Informe as datas." };
  const startAt = localToDate(from, startT);
  const endAt = localToDate(to, endT);
  if (endAt <= startAt) return { error: "O fim precisa ser depois do início." };
  await db.insert(s.timeOff).values({ professionalId: profId, startAt, endAt, reason: str(f, "reason") });
  revalidatePath("/admin/profissionais", "layout");
  revalidatePath("/admin/configuracoes");
  revalidatePath("/admin");
  return { ok: "Bloqueio adicionado." };
}

export async function deleteTimeOffAction(f: FormData) {
  const db = await requireAdmin();
  await db.delete(s.timeOff).where(eq(s.timeOff.id, num(f, "id")));
  revalidatePath("/admin/profissionais", "layout");
  revalidatePath("/admin/configuracoes");
  revalidatePath("/admin");
}

// ---------- Clientes ----------

export async function saveCustomerAction(_: ActionState, f: FormData): Promise<ActionState> {
  const db = await requireAdmin();
  await db
    .update(s.customers)
    .set({ name: str(f, "name"), notes: str(f, "notes") })
    .where(eq(s.customers.id, num(f, "id")));
  revalidatePath(`/admin/clientes/${num(f, "id")}`);
  return { ok: "Salvo." };
}

// ---------- Conversas ----------

export async function staffReplyAction(f: FormData) {
  const db = await requireAdmin();
  const body = str(f, "body");
  if (body) await staffReply(db, num(f, "conversationId"), body);
  revalidatePath(`/admin/conversas/${num(f, "conversationId")}`);
}

export async function setAiPausedAction(f: FormData) {
  const db = await requireAdmin();
  const paused = str(f, "paused") === "1";
  await db
    .update(s.conversations)
    .set({ aiPaused: paused, ...(paused ? {} : { needsHuman: false, humanReason: "" }) })
    .where(eq(s.conversations.id, num(f, "conversationId")));
  revalidatePath("/admin/conversas", "layout");
}

// ---------- Simulador ----------

export async function simulateAction(_: unknown, f: FormData): Promise<{ error?: string; at: number }> {
  const db = await requireAdmin();
  const phone = str(f, "phone");
  const text = str(f, "text");
  if (!text) return { at: Date.now() };
  try {
    await handleIncoming(db, { phone, text, name: str(f, "name") || undefined });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Erro", at: Date.now() };
  }
  revalidatePath("/admin/simulador");
  return { at: Date.now() };
}

export async function resetSimulationAction(f: FormData) {
  const db = await requireAdmin();
  const phone = str(f, "phone").replace(/\D/g, "");
  const [conv] = await db.select().from(s.conversations).where(eq(s.conversations.phone, phone));
  if (conv) {
    await db.delete(s.messages).where(eq(s.messages.conversationId, conv.id));
    await db
      .update(s.conversations)
      .set({ aiHistory: [], aiPaused: false, needsHuman: false, humanReason: "" })
      .where(and(eq(s.conversations.id, conv.id)));
  }
  revalidatePath("/admin/simulador");
}

// ---------- Configurações ----------

export async function saveSettingsAction(_: ActionState, f: FormData): Promise<ActionState> {
  const db = await requireAdmin();
  await db
    .update(s.settings)
    .set({
      businessName: str(f, "businessName") || "Dellas",
      address: str(f, "address"),
      phone: str(f, "phone"),
      instagram: str(f, "instagram"),
      mapsUrl: str(f, "mapsUrl"),
      openingHours: str(f, "openingHours"),
      tagline: str(f, "tagline"),
      highlights: str(f, "highlights"),
      knowledge: str(f, "knowledge"),
      slotStepMin: Math.max(5, num(f, "slotStepMin") || 15),
      minAdvanceMin: Math.max(0, num(f, "minAdvanceMin") || 0),
      maxDaysAhead: Math.max(1, num(f, "maxDaysAhead") || 30),
      reminderHours: Math.max(1, num(f, "reminderHours") || 24),
      dailyAgendaHour: Math.min(23, Math.max(0, num(f, "dailyAgendaHour") || 7)),
      aiEnabled: f.get("aiEnabled") === "on",
    })
    .where(eq(s.settings.id, 1));
  revalidatePath("/admin", "layout");
  return { ok: "Configurações salvas." };
}

export async function logoutAction() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
