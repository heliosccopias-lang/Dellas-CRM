import {
  pgTable,
  serial,
  integer,
  text,
  boolean,
  timestamp,
  jsonb,
  primaryKey,
  index,
} from "drizzle-orm/pg-core";

export const settings = pgTable("settings", {
  id: integer("id").primaryKey(),
  businessName: text("business_name").notNull(),
  address: text("address").notNull().default(""),
  /** WhatsApp do salão, mostrado na página de agendamento */
  phone: text("phone").notNull().default(""),
  instagram: text("instagram").notNull().default(""),
  /** link do mapa; vazio = busca do endereço no Google Maps */
  mapsUrl: text("maps_url").notNull().default(""),
  /** horário de funcionamento escrito à mão; vazio = calculado pelos expedientes */
  openingHours: text("opening_hours").notNull().default(""),
  /** frase de apresentação no topo da página de agendamento */
  tagline: text("tagline").notNull().default(""),
  /** especialidades, uma por linha; também dá a ordem das categorias de serviço */
  highlights: text("highlights").notNull().default(""),
  knowledge: text("knowledge").notNull().default(""),
  slotStepMin: integer("slot_step_min").notNull().default(15),
  minAdvanceMin: integer("min_advance_min").notNull().default(60),
  maxDaysAhead: integer("max_days_ahead").notNull().default(30),
  reminderHours: integer("reminder_hours").notNull().default(24),
  dailyAgendaHour: integer("daily_agenda_hour").notNull().default(7),
  aiEnabled: boolean("ai_enabled").notNull().default(true),
});

export const professionals = pgTable("professionals", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull().default(""),
  active: boolean("active").notNull().default(true),
  lastDailyAgendaOn: text("last_daily_agenda_on"),
});

export const services = pgTable("services", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  durationMin: integer("duration_min").notNull(),
  priceCents: integer("price_cents").notNull().default(0),
  priceFrom: boolean("price_from").notNull().default(false),
  description: text("description").notNull().default(""),
  /** categoria mostrada no site (ex.: Manicure, Cabeleireira, Podologia) */
  category: text("category").notNull().default(""),
  active: boolean("active").notNull().default(true),
});

export const professionalServices = pgTable(
  "professional_services",
  {
    professionalId: integer("professional_id")
      .notNull()
      .references(() => professionals.id, { onDelete: "cascade" }),
    serviceId: integer("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.professionalId, t.serviceId] })],
);

/** Intervalos de trabalho semanais. Vários por dia permitem intervalo de almoço. */
export const workingHours = pgTable("working_hours", {
  id: serial("id").primaryKey(),
  professionalId: integer("professional_id")
    .notNull()
    .references(() => professionals.id, { onDelete: "cascade" }),
  weekday: integer("weekday").notNull(), // 0 = domingo
  startMin: integer("start_min").notNull(),
  endMin: integer("end_min").notNull(),
});

/** Folgas, férias e feriados. professionalId nulo = vale para o salão todo. */
export const timeOff = pgTable("time_off", {
  id: serial("id").primaryKey(),
  professionalId: integer("professional_id").references(() => professionals.id, {
    onDelete: "cascade",
  }),
  startAt: timestamp("start_at", { withTimezone: true }).notNull(),
  endAt: timestamp("end_at", { withTimezone: true }).notNull(),
  reason: text("reason").notNull().default(""),
});

export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().default(""),
  phone: text("phone").notNull().unique(),
  notes: text("notes").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const APPOINTMENT_STATUSES = [
  "booked",
  "confirmed",
  "cancelled",
  "done",
  "no_show",
] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export const appointments = pgTable(
  "appointments",
  {
    id: serial("id").primaryKey(),
    customerId: integer("customer_id")
      .notNull()
      .references(() => customers.id),
    professionalId: integer("professional_id")
      .notNull()
      .references(() => professionals.id),
    serviceId: integer("service_id")
      .notNull()
      .references(() => services.id),
    startAt: timestamp("start_at", { withTimezone: true }).notNull(),
    endAt: timestamp("end_at", { withTimezone: true }).notNull(),
    status: text("status").$type<AppointmentStatus>().notNull().default("booked"),
    source: text("source").notNull().default("admin"), // whatsapp | web | admin
    priceCents: integer("price_cents").notNull().default(0),
    notes: text("notes").notNull().default(""),
    /** Recado do cliente só para a profissional (não sai na agenda geral). */
    professionalNote: text("professional_note").notNull().default(""),
    reminderSentAt: timestamp("reminder_sent_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("appointments_prof_start").on(t.professionalId, t.startAt)],
);

export const waitlist = pgTable("waitlist", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id")
    .notNull()
    .references(() => customers.id),
  serviceId: integer("service_id")
    .notNull()
    .references(() => services.id),
  date: text("date").notNull(), // YYYY-MM-DD (horário local)
  notifiedAt: timestamp("notified_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const conversations = pgTable("conversations", {
  id: serial("id").primaryKey(),
  phone: text("phone").notNull().unique(),
  customerId: integer("customer_id").references(() => customers.id),
  aiPaused: boolean("ai_paused").notNull().default(false),
  needsHuman: boolean("needs_human").notNull().default(false),
  humanReason: text("human_reason").notNull().default(""),
  lastMessageAt: timestamp("last_message_at", { withTimezone: true }).notNull().defaultNow(),
  /** Histórico enviado à IA (formato da API). Só cresce; é reiniciado após horas sem conversa. */
  aiHistory: jsonb("ai_history").$type<unknown[]>().notNull().default([]),
});

export const messages = pgTable(
  "messages",
  {
    id: serial("id").primaryKey(),
    conversationId: integer("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    author: text("author").notNull(), // customer | ai | staff | system
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("messages_conv").on(t.conversationId, t.createdAt)],
);
