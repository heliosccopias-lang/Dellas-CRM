import { describe, it, expect } from "vitest";
import { parseEvolutionWebhook } from "../src/lib/whatsapp";

describe("webhook da Evolution", () => {
  it("lê texto, ignora grupos e mensagens próprias, e resolve @lid", () => {
    const out = parseEvolutionWebhook({
      event: "messages.upsert",
      instance: "x",
      data: [
        { key: { remoteJid: "5551999998888@s.whatsapp.net", fromMe: false, id: "A" }, pushName: "Ana", message: { conversation: "oi" }, messageType: "conversation" },
        { key: { remoteJid: "123@g.us", fromMe: false, id: "B" }, message: { conversation: "grupo" } },
        { key: { remoteJid: "5551999998888@s.whatsapp.net", fromMe: true, id: "C" }, message: { conversation: "eu" } },
        { key: { remoteJid: "999@lid", remoteJidAlt: "5551977776666@s.whatsapp.net", fromMe: false, id: "D" }, message: { extendedTextMessage: { text: "quero marcar" } } },
        { key: { remoteJid: "5551911112222@s.whatsapp.net", fromMe: false, id: "E" }, message: { audioMessage: {} }, messageType: "audioMessage" },
      ],
    });
    expect(out).toEqual([
      { id: "A", from: "5551999998888", name: "Ana", type: "text", text: "oi" },
      { id: "D", from: "5551977776666", name: undefined, type: "text", text: "quero marcar" },
      { id: "E", from: "5551911112222", name: undefined, type: "audio", text: undefined },
    ]);
    expect(parseEvolutionWebhook({ event: "connection.update", data: {} })).toEqual([]);
    expect(parseEvolutionWebhook({ event: "MESSAGES_UPSERT", data: { key: { remoteJid: "5551@s.whatsapp.net" }, message: { conversation: "x" } } })).toHaveLength(1);
  });
});
