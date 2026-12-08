import { and, eq } from "drizzle-orm";
import type Anthropic from "@anthropic-ai/sdk";
import type { DB } from "@/db";
import * as s from "@/db/schema";
import { aiConfigured, runAgent, type AgentContext } from "./ai";
import { getSettings, normalizePhone, upsertCustomer } from "./booking";
import { fmtDateLong } from "./time";
import { sendText } from "./whatsapp";

/** Depois deste tempo sem mensagens, a IA começa um histórico novo. */
const HISTORY_RESET_MS = 6 * 60 * 60 * 1000;

export async function getOrCreateConversation(db: DB, phoneRaw: string) {
  const phone = normalizePhone(phoneRaw);
  const [found] = await db.select().from(s.conversations).where(eq(s.conversations.phone, phone));
  if (found) return found;
  const [c] = await db.insert(s.conversations).values({ phone }).onConflictDoNothing().returning();
  if (c) return c;
  const [again] = await db.select().from(s.conversations).where(eq(s.conversations.phone, phone));
  return again;
}

export async function logMessage(db: DB, conversationId: number, author: string, body: string) {
  await db.insert(s.messages).values({ conversationId, author, body });
  await db
    .update(s.conversations)
    .set({ lastMessageAt: new Date() })
    .where(eq(s.conversations.id, conversationId));
}

/** Envia uma mensagem ao cliente e registra na conversa. */
export async function sendToCustomer(db: DB, phone: string, body: string, author: "ai" | "staff" | "system") {
  const conv = await getOrCreateConversation(db, phone);
  await logMessage(db, conv.id, author, body);
  await sendText(conv.phone, body);
}

/** Avisa a equipe (número em NOTIFY_PHONE) pelo WhatsApp. */
export async function notifyStaff(text: string) {
  const to = process.env.NOTIFY_PHONE;
  if (to) await sendText(normalizePhone(to), text);
  else console.log("[aviso-equipe]", text);
}

export interface IncomingResult {
  replies: string[];
}

/** Trata uma mensagem recebida (do webhook ou do simulador). */
export async function handleIncoming(
  db: DB,
  input: { phone: string; name?: string; text?: string; type?: string },
): Promise<IncomingResult> {
  const settings = await getSettings(db);
  const customer = await upsertCustomer(db, input.phone, input.name);
  let conv = await getOrCreateConversation(db, customer.phone);
  if (!conv.customerId) {
    await db.update(s.conversations).set({ customerId: customer.id }).where(eq(s.conversations.id, conv.id));
  }
  const previousAt = conv.lastMessageAt;
  const text = (input.text ?? "").trim();
  const isText = !input.type || input.type === "text" || Boolean(text);
  await logMessage(db, conv.id, "customer", isText ? text : `[${input.type}]`);

  if (conv.aiPaused || !settings.aiEnabled) return { replies: [] };

  const replies: string[] = [];
  const reply = async (body: string) => {
    replies.push(body);
    await logMessage(db, conv.id, "ai", body);
    await sendText(conv.phone, body);
  };

  if (!isText) {
    await reply("Por enquanto eu só consigo ler mensagens de texto. Pode me escrever o que precisa?");
    return { replies };
  }
  if (!aiConfigured()) {
    await reply("Recebemos sua mensagem! Em breve alguém da equipe responde.");
    return { replies };
  }

  const ctx: AgentContext = {
    db,
    customer: { id: customer.id, name: customer.name, phone: customer.phone },
    onHandoff: async (reason) => {
      await db
        .update(s.conversations)
        .set({ aiPaused: true, needsHuman: true, humanReason: reason })
        .where(eq(s.conversations.id, conv.id));
      await notifyStaff(
        `Atendimento humano pedido\nCliente: ${customer.name || "sem nome"} (${customer.phone})\nMotivo: ${reason}`,
      );
    },
    onWaitlistOpen: async (waiting, date) => {
      for (const w of waiting) {
        await sendToCustomer(
          db,
          w.phone,
          `Oi${w.name ? `, ${w.name}` : ""}! Abriu uma vaga para ${w.serviceName} em ${fmtDateLong(date)}. Quer que eu veja os horários para você?`,
          "system",
        );
      }
    },
    onCustomerName: async (name) => {
      await db.update(s.customers).set({ name: name.trim() }).where(eq(s.customers.id, customer.id));
      ctx.customer.name = name.trim();
    },
  };

  const stale = Date.now() - previousAt.getTime() > HISTORY_RESET_MS;
  const history = (stale ? [] : conv.aiHistory) as Anthropic.Beta.BetaMessageParam[];
  try {
    const out = await runAgent(ctx, history, text);
    await db.update(s.conversations).set({ aiHistory: out.history }).where(eq(s.conversations.id, conv.id));
    [conv] = await db.select().from(s.conversations).where(eq(s.conversations.id, conv.id));
    if (out.reply) await reply(out.reply);
  } catch (e) {
    console.error("[ai] falhou", e);
    await ctx.onHandoff("Erro técnico na IA.");
    await reply("Tive um probleminha aqui. Já chamei alguém da equipe para te responder.");
  }
  return { replies };
}

/** Resposta manual da equipe: pausa a IA nesta conversa. */
export async function staffReply(db: DB, conversationId: number, body: string) {
  const [conv] = await db.select().from(s.conversations).where(eq(s.conversations.id, conversationId));
  if (!conv) return;
  await db
    .update(s.conversations)
    .set({ aiPaused: true, needsHuman: false })
    .where(and(eq(s.conversations.id, conversationId)));
  await logMessage(db, conv.id, "staff", body);
  await sendText(conv.phone, body);
}
