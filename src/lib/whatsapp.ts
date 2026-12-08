import crypto from "node:crypto";

/**
 * Duas formas de conectar o WhatsApp:
 *  - Evolution API (EVOLUTION_API_URL, EVOLUTION_API_KEY, EVOLUTION_INSTANCE): gratuita, conecta por QR Code.
 *  - API oficial da Meta (WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID).
 * Sem nenhuma das duas o sistema funciona em modo de teste: nada é enviado,
 * as mensagens só ficam registradas no painel (use o Simulador).
 */
const VERSION = process.env.WHATSAPP_API_VERSION ?? "v26.0";

export type Provider = "evolution" | "meta" | "test";

export function provider(): Provider {
  if (process.env.EVOLUTION_API_URL && process.env.EVOLUTION_API_KEY && process.env.EVOLUTION_INSTANCE) return "evolution";
  if (process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID) return "meta";
  return "test";
}

export const whatsappConfigured = () => provider() !== "test";

async function evolutionSendText(to: string, text: string) {
  const base = process.env.EVOLUTION_API_URL!.replace(/\/+$/, "");
  const res = await fetch(`${base}/message/sendText/${encodeURIComponent(process.env.EVOLUTION_INSTANCE!)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: process.env.EVOLUTION_API_KEY! },
    body: JSON.stringify({ number: to, text, delay: 1200 }),
  });
  if (!res.ok) {
    const body = await res.text();
    console.error("[evolution] falha ao enviar", res.status, body);
    return { ok: false, error: body };
  }
  return { ok: true };
}

async function post(body: Record<string, unknown>) {
  if (provider() === "evolution") {
    if (body.type === "text") return evolutionSendText(String(body.to), (body.text as { body: string }).body);
    return { ok: false, error: "Evolution: só mensagens de texto" };
  }
  if (provider() === "test") {
    console.log("[whatsapp:modo-teste]", JSON.stringify(body));
    return { ok: true, test: true };
  }
  const res = await fetch(
    `https://graph.facebook.com/${VERSION}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
      },
      body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", ...body }),
    },
  );
  if (!res.ok) {
    const text = await res.text();
    console.error("[whatsapp] falha ao enviar", res.status, text);
    return { ok: false, error: text };
  }
  return { ok: true };
}

export function sendText(to: string, body: string) {
  return post({ to, type: "text", text: { preview_url: false, body } });
}

/**
 * Mensagens iniciadas pelo salão (lembrete, agenda do dia) fora da janela de 24h
 * precisam de um modelo (template) aprovado na Meta. Os parâmetros preenchem {{1}}, {{2}}...
 */
export function sendTemplate(to: string, name: string, params: string[], fallbackText: string, lang = "pt_BR") {
  // Modelos só existem na API oficial; pela Evolution vai como texto normal.
  if (provider() !== "meta") return sendText(to, fallbackText);
  return post({
    to,
    type: "template",
    template: {
      name,
      language: { code: lang },
      components: [{ type: "body", parameters: params.map((text) => ({ type: "text", text })) }],
    },
  });
}

export function markRead(messageId: string) {
  if (provider() !== "meta") return Promise.resolve({ ok: true });
  return post({ status: "read", message_id: messageId });
}

/** Confere a assinatura X-Hub-Signature-256 enviada pela Meta. */
export function validSignature(rawBody: string, header: string | null): boolean {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret) return process.env.NODE_ENV !== "production";
  if (!header?.startsWith("sha256=")) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  const got = header.slice(7);
  return got.length === expected.length && crypto.timingSafeEqual(Buffer.from(got), Buffer.from(expected));
}

export interface IncomingMessage {
  id: string;
  from: string;
  name?: string;
  type: string;
  text?: string;
}

/** Extrai as mensagens recebidas do payload do webhook. */
export function parseWebhook(payload: unknown): IncomingMessage[] {
  const out: IncomingMessage[] = [];
  const p = payload as {
    entry?: { changes?: { value?: {
      contacts?: { wa_id: string; profile?: { name?: string } }[];
      messages?: {
        id: string; from: string; type: string;
        text?: { body: string };
        button?: { text: string };
        interactive?: { button_reply?: { title: string }; list_reply?: { title: string } };
      }[];
    } }[] }[];
  };
  for (const e of p.entry ?? []) {
    for (const c of e.changes ?? []) {
      const v = c.value;
      for (const m of v?.messages ?? []) {
        const contact = v?.contacts?.find((x) => x.wa_id === m.from);
        const text =
          m.text?.body ??
          m.button?.text ??
          m.interactive?.button_reply?.title ??
          m.interactive?.list_reply?.title;
        out.push({ id: m.id, from: m.from, name: contact?.profile?.name, type: m.type, text });
      }
    }
  }
  return out;
}

/** Confere o token do webhook da Evolution (?token=... na URL configurada). */
export function validEvolutionToken(url: string): boolean {
  const expected = process.env.EVOLUTION_WEBHOOK_TOKEN;
  if (!expected) return process.env.NODE_ENV !== "production";
  return new URL(url).searchParams.get("token") === expected;
}

/** Extrai mensagens recebidas do webhook da Evolution API (evento messages.upsert). */
export function parseEvolutionWebhook(payload: unknown): IncomingMessage[] {
  const p = payload as { event?: string; instance?: string; data?: unknown };
  const event = String(p.event ?? "").toLowerCase().replace("_", ".");
  if (event !== "messages.upsert") return [];
  const instance = process.env.EVOLUTION_INSTANCE;
  if (instance && p.instance && p.instance !== instance) return [];
  const list = (Array.isArray(p.data) ? p.data : [p.data]) as {
    key?: { remoteJid?: string; remoteJidAlt?: string; senderPn?: string; fromMe?: boolean; id?: string };
    pushName?: string;
    messageType?: string;
    message?: {
      conversation?: string;
      extendedTextMessage?: { text?: string };
      buttonsResponseMessage?: { selectedDisplayText?: string };
      listResponseMessage?: { title?: string };
    };
  }[];
  const out: IncomingMessage[] = [];
  for (const d of list) {
    const k = d?.key;
    if (!k?.remoteJid || k.fromMe) continue;
    // Ignora grupos, status e canais
    if (/@(g\.us|broadcast|newsletter)$/.test(k.remoteJid)) continue;
    // Contas novas do WhatsApp usam "@lid"; o número real vem em remoteJidAlt/senderPn
    const jid = k.remoteJid.endsWith("@lid") ? (k.remoteJidAlt ?? k.senderPn ?? "") : k.remoteJid;
    const from = jid.split("@")[0].replace(/\D/g, "");
    if (!from) continue;
    const m = d.message ?? {};
    const text =
      m.conversation ??
      m.extendedTextMessage?.text ??
      m.buttonsResponseMessage?.selectedDisplayText ??
      m.listResponseMessage?.title;
    const type = text ? "text" : (d.messageType ?? "unknown").replace(/Message$/, "");
    out.push({ id: k.id ?? "", from, name: d.pushName, type, text });
  }
  return out;
}
