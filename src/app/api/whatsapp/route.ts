import { after, NextResponse } from "next/server";
import { getDb } from "@/db";
import { handleIncoming } from "@/lib/conversation";
import {
  markRead,
  parseEvolutionWebhook,
  parseWebhook,
  validEvolutionToken,
  validSignature,
  type IncomingMessage,
} from "@/lib/whatsapp";

// Verificação do webhook pela Meta
export async function GET(req: Request) {
  const u = new URL(req.url);
  if (
    u.searchParams.get("hub.mode") === "subscribe" &&
    u.searchParams.get("hub.verify_token") === process.env.WHATSAPP_VERIFY_TOKEN
  ) {
    return new Response(u.searchParams.get("hub.challenge") ?? "", { status: 200 });
  }
  return new Response("forbidden", { status: 403 });
}

// Mensagens recebidas (Evolution API ou Meta): responde 200 na hora e processa em seguida
export async function POST(req: Request) {
  const raw = await req.text();
  let payload: { event?: string; object?: string };
  try {
    payload = JSON.parse(raw);
  } catch {
    return new Response("bad json", { status: 400 });
  }
  let incoming: IncomingMessage[];
  if (payload.event) {
    if (!validEvolutionToken(req.url)) return new Response("invalid token", { status: 401 });
    incoming = parseEvolutionWebhook(payload);
  } else {
    if (!validSignature(raw, req.headers.get("x-hub-signature-256"))) {
      return new Response("invalid signature", { status: 401 });
    }
    incoming = parseWebhook(payload);
  }
  after(async () => {
    const db = await getDb();
    for (const m of incoming) {
      await markRead(m.id);
      try {
        await handleIncoming(db, { phone: m.from, name: m.name, text: m.text, type: m.type });
      } catch (e) {
        console.error("[webhook] erro ao tratar mensagem", e);
      }
    }
  });
  return NextResponse.json({ ok: true });
}
