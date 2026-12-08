import { describe, it, expect } from "vitest";
process.env.PGLITE_DIR = "memory://";
process.env.ANTHROPIC_API_KEY = "test";
import type Anthropic from "@anthropic-ai/sdk";
import { eq } from "drizzle-orm";
import { getDb } from "../src/db";
import * as s from "../src/db/schema";
import { setAnthropicClient } from "../src/lib/ai";
import { handleIncoming } from "../src/lib/conversation";
import { upcomingForCustomer, upsertCustomer } from "../src/lib/booking";
import { addDays, localDateStr, localWeekday } from "../src/lib/time";

describe("secretária IA (API simulada)", () => {
  it("consulta horários, agenda e responde", async () => {
    const db = await getDb();
    const [svc] = await db.select().from(s.services);
    let day = localDateStr(new Date());
    do day = addDays(day, 1); while (localWeekday(day) !== 3);

    const calls: Anthropic.Beta.MessageCreateParams[] = [];
    const script = [
      { stop_reason: "tool_use", content: [{ type: "tool_use", id: "t1", name: "horarios_disponiveis", input: { servico_id: svc.id, data: day } }] },
      { stop_reason: "tool_use", content: [{ type: "tool_use", id: "t2", name: "agendar", input: { servico_id: svc.id, inicio: `${day}T10:00` } }] },
      { stop_reason: "end_turn", content: [{ type: "text", text: "Prontinho, marcado às 10:00!" }] },
    ];
    setAnthropicClient({
      beta: { messages: { create: async (p: Anthropic.Beta.MessageCreateParams) => { calls.push(structuredClone(p)); return script.shift(); } } },
    } as unknown as Anthropic);

    const out = await handleIncoming(db, { phone: "5551988887777", name: "Carla", text: "quero marcar quarta 10h" });
    expect(out.replies).toEqual(["Prontinho, marcado às 10:00!"]);

    // A ferramenta de horários devolveu dados reais da agenda
    const toolResult = JSON.stringify(calls[1].messages.at(-1));
    expect(toolResult).toContain("10:00");
    // Histórico só cresce: cada chamada começa com as mensagens da anterior
    expect(JSON.stringify(calls[2].messages.slice(0, calls[1].messages.length))).toBe(JSON.stringify(calls[1].messages));

    const c = await upsertCustomer(db, "5551988887777");
    const up = await upcomingForCustomer(db, c.id);
    expect(up).toHaveLength(1);
    expect(up[0].source).toBe("whatsapp");
  });

  it("transfere para humano e pausa a IA", async () => {
    const db = await getDb();
    let n = 0;
    setAnthropicClient({
      beta: { messages: { create: async () => (n++ === 0
        ? { stop_reason: "tool_use", content: [{ type: "tool_use", id: "h", name: "transferir_para_humano", input: { motivo: "reclamação" } }] }
        : { stop_reason: "end_turn", content: [{ type: "text", text: "Já chamei a equipe." }] }) } },
    } as unknown as Anthropic);
    await handleIncoming(db, { phone: "5551977776666", text: "quero falar com alguém" });
    const second = await handleIncoming(db, { phone: "5551977776666", text: "alô?" });
    expect(second.replies).toEqual([]); // IA pausada
    const [conv] = await db.select().from(s.conversations).where(eq(s.conversations.phone, "5551977776666"));
    expect(conv.needsHuman).toBe(true);
  });
});
