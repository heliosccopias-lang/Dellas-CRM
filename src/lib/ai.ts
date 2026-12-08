import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import type { DB } from "@/db";
import {
  BookingError,
  addToWaitlist,
  bookAppointment,
  cancelAppointment,
  confirmAppointment,
  findSlots,
  getSettings,
  listServices,
  professionalsForService,
  rescheduleAppointment,
  upcomingForCustomer,
} from "./booking";
import {
  addDays,
  fmtDateLong,
  fmtDateTime,
  fmtMoney,
  fmtTime,
  localDateStr,
  localIso,
  parseLocalDateTime,
} from "./time";

type Msg = Anthropic.Beta.BetaMessageParam;

export interface AgentContext {
  db: DB;
  customer: { id: number; name: string; phone: string };
  /** chamado quando a IA pede ajuda humana */
  onHandoff: (reason: string) => Promise<void>;
  /** chamado quando um cancelamento libera vaga para a lista de espera */
  onWaitlistOpen: (
    waiting: { phone: string; name: string; serviceName: string }[],
    date: string,
  ) => Promise<void>;
  /** chamado quando o cliente informa o nome */
  onCustomerName: (name: string) => Promise<void>;
}

export const aiConfigured = () =>
  Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);

const MODEL = process.env.ANTHROPIC_MODEL ?? "claude-opus-5-5";

const tools: Anthropic.Beta.BetaTool[] = [
  {
    name: "listar_servicos",
    description: "Lista os serviços oferecidos com id, duração, preço e quais profissionais fazem cada um.",
    input_schema: { type: "object", properties: {} },
  },
  {
    name: "horarios_disponiveis",
    description:
      "Consulta os horários livres reais da agenda para um serviço em uma data. Sempre use antes de oferecer horários.",
    input_schema: {
      type: "object",
      properties: {
        servico_id: { type: "integer" },
        data: { type: "string", description: "YYYY-MM-DD" },
        profissional_id: { type: "integer", description: "Opcional: só deste profissional" },
      },
      required: ["servico_id", "data"],
    },
  },
  {
    name: "agendar",
    description:
      "Marca o horário. Use só depois que o cliente escolheu serviço, dia e horário que vieram de horarios_disponiveis.",
    input_schema: {
      type: "object",
      properties: {
        servico_id: { type: "integer" },
        inicio: { type: "string", description: "YYYY-MM-DDTHH:MM no horário local" },
        profissional_id: { type: "integer" },
        observacao: { type: "string" },
      },
      required: ["servico_id", "inicio"],
    },
  },
  {
    name: "meus_agendamentos",
    description: "Lista os próximos agendamentos deste cliente, com id.",
    input_schema: { type: "object", properties: {} },
  },
  {
    name: "cancelar_agendamento",
    description: "Cancela um agendamento do cliente. Confirme com o cliente antes.",
    input_schema: {
      type: "object",
      properties: { agendamento_id: { type: "integer" } },
      required: ["agendamento_id"],
    },
  },
  {
    name: "remarcar_agendamento",
    description: "Muda um agendamento do cliente para um novo horário livre.",
    input_schema: {
      type: "object",
      properties: {
        agendamento_id: { type: "integer" },
        novo_inicio: { type: "string", description: "YYYY-MM-DDTHH:MM" },
        profissional_id: { type: "integer" },
      },
      required: ["agendamento_id", "novo_inicio"],
    },
  },
  {
    name: "confirmar_presenca",
    description: "Registra que o cliente confirmou que vem ao agendamento.",
    input_schema: {
      type: "object",
      properties: { agendamento_id: { type: "integer" } },
      required: ["agendamento_id"],
    },
  },
  {
    name: "entrar_lista_espera",
    description: "Coloca o cliente na lista de espera de um serviço em um dia sem vaga. Ele é avisado se abrir vaga.",
    input_schema: {
      type: "object",
      properties: { servico_id: { type: "integer" }, data: { type: "string" } },
      required: ["servico_id", "data"],
    },
  },
  {
    name: "salvar_nome_cliente",
    description: "Guarda o nome do cliente quando ele informar.",
    input_schema: {
      type: "object",
      properties: { nome: { type: "string" } },
      required: ["nome"],
    },
  },
  {
    name: "transferir_para_humano",
    description:
      "Passa a conversa para a equipe. Use quando não souber responder com certeza, quando houver reclamação ou quando o cliente pedir uma pessoa.",
    input_schema: {
      type: "object",
      properties: { motivo: { type: "string" } },
      required: ["motivo"],
    },
  },
];

const S = {
  horarios: z.object({ servico_id: z.number().int(), data: z.string(), profissional_id: z.number().int().optional() }),
  agendar: z.object({
    servico_id: z.number().int(),
    inicio: z.string(),
    profissional_id: z.number().int().optional(),
    observacao: z.string().optional(),
  }),
  id: z.object({ agendamento_id: z.number().int() }),
  remarcar: z.object({
    agendamento_id: z.number().int(),
    novo_inicio: z.string(),
    profissional_id: z.number().int().optional(),
  }),
  espera: z.object({ servico_id: z.number().int(), data: z.string() }),
  nome: z.object({ nome: z.string().min(1) }),
  motivo: z.object({ motivo: z.string() }),
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

async function runTool(ctx: AgentContext, name: string, input: unknown): Promise<string> {
  const { db, customer } = ctx;
  switch (name) {
    case "listar_servicos": {
      const svcs = await listServices(db);
      const lines = [];
      for (const sv of svcs) {
        const profs = await professionalsForService(db, sv.id);
        lines.push(
          `id ${sv.id}: ${sv.name}, ${sv.durationMin} min, ${sv.priceFrom ? "a partir de " : ""}${fmtMoney(sv.priceCents)}` +
            (sv.description ? `, ${sv.description}` : "") +
            `. Profissionais: ${profs.map((p) => `${p.name} (id ${p.id})`).join(", ") || "nenhum"}`,
        );
      }
      return lines.join("\n") || "Nenhum serviço cadastrado.";
    }
    case "horarios_disponiveis": {
      const a = S.horarios.parse(input);
      if (!DATE_RE.test(a.data)) return "Data inválida, use YYYY-MM-DD.";
      const slots = await findSlots(db, { serviceId: a.servico_id, date: a.data, professionalId: a.profissional_id });
      if (!slots.length) return `Sem horários livres em ${fmtDateLong(a.data)}.`;
      const byProf = new Map<string, string[]>();
      for (const sl of slots) {
        const k = `${sl.professionalName} (id ${sl.professionalId})`;
        byProf.set(k, [...(byProf.get(k) ?? []), fmtTime(sl.start)]);
      }
      return (
        `Horários livres em ${fmtDateLong(a.data)}:\n` +
        [...byProf].map(([k, v]) => `${k}: ${v.join(", ")}`).join("\n")
      );
    }
    case "agendar": {
      const a = S.agendar.parse(input);
      const start = parseLocalDateTime(a.inicio);
      if (!start) return "Horário inválido, use YYYY-MM-DDTHH:MM.";
      const appt = await bookAppointment(db, {
        customerId: customer.id,
        serviceId: a.servico_id,
        start,
        professionalId: a.profissional_id,
        source: "whatsapp",
        notes: a.observacao,
      });
      return `Agendado. id ${appt.id}: ${appt.serviceName} com ${appt.professionalName}, ${fmtDateTime(appt.startAt)}.`;
    }
    case "meus_agendamentos": {
      const list = await upcomingForCustomer(db, customer.id);
      if (!list.length) return "O cliente não tem agendamentos futuros.";
      return list
        .map(
          (x) =>
            `id ${x.id}: ${x.serviceName} com ${x.professionalName}, ${fmtDateTime(x.startAt)} (${localIso(x.startAt)}), ${x.status === "confirmed" ? "confirmado" : "aguardando confirmação"}`,
        )
        .join("\n");
    }
    case "cancelar_agendamento": {
      const a = S.id.parse(input);
      const r = await cancelAppointment(db, a.agendamento_id, customer.id);
      if (r.waiting.length) await ctx.onWaitlistOpen(r.waiting, r.date);
      return `Agendamento ${a.agendamento_id} cancelado.`;
    }
    case "remarcar_agendamento": {
      const a = S.remarcar.parse(input);
      const start = parseLocalDateTime(a.novo_inicio);
      if (!start) return "Horário inválido.";
      const u = await rescheduleAppointment(db, a.agendamento_id, start, {
        customerId: customer.id,
        professionalId: a.profissional_id,
      });
      return `Remarcado para ${fmtDateTime(u.startAt)} com ${u.professionalName}.`;
    }
    case "confirmar_presenca": {
      const a = S.id.parse(input);
      await confirmAppointment(db, a.agendamento_id, customer.id);
      return "Presença confirmada.";
    }
    case "entrar_lista_espera": {
      const a = S.espera.parse(input);
      if (!DATE_RE.test(a.data)) return "Data inválida.";
      await addToWaitlist(db, customer.id, a.servico_id, a.data);
      return `Cliente na lista de espera para ${fmtDateLong(a.data)}.`;
    }
    case "salvar_nome_cliente": {
      const a = S.nome.parse(input);
      await ctx.onCustomerName(a.nome);
      return "Nome salvo.";
    }
    case "transferir_para_humano": {
      const a = S.motivo.parse(input);
      await ctx.onHandoff(a.motivo);
      return "Equipe avisada. A IA fica pausada nesta conversa até a equipe responder.";
    }
  }
  return `Ferramenta desconhecida: ${name}`;
}

async function systemPrompt(ctx: AgentContext): Promise<string> {
  const st = await getSettings(ctx.db);
  return [
    `Você é a secretária virtual do ${st.businessName}, atendendo clientes pelo WhatsApp em português do Brasil.`,
    `Endereço: ${st.address}.${st.phone ? ` Telefone: ${st.phone}.` : ""}`,
    "",
    "Informações do negócio (use só isto para responder dúvidas):",
    st.knowledge || "(nenhuma)",
    "",
    "Como trabalhar:",
    "- Horários, preços, serviços e profissionais vêm sempre das ferramentas. Nunca invente nem suponha um horário livre: consulte horarios_disponiveis antes de oferecer.",
    "- Se a resposta para uma dúvida não está nas informações acima nem nas ferramentas, diga que vai verificar e use transferir_para_humano.",
    "- Antes de agendar, confirme serviço, dia, horário e profissional em uma frase. Agende quando o cliente concordar.",
    "- Antes de cancelar, confirme qual agendamento.",
    "- Se o cliente responder SIM (ou parecido) a um lembrete, registre com confirmar_presenca.",
    "- Se o dia pedido não tiver vaga, ofereça os dias seguintes ou a lista de espera.",
    "- Se ainda não souber o nome do cliente, pergunte de forma natural antes de agendar e salve com salvar_nome_cliente.",
    "- Mensagens curtas, simpáticas, sem markdown (o WhatsApp mostra *negrito* com um asterisco só). Liste horários em uma linha.",
  ].join("\n");
}

async function contextNote(ctx: AgentContext, now: Date): Promise<string> {
  const today = localDateStr(now);
  const upcoming = await upcomingForCustomer(ctx.db, ctx.customer.id, now);
  return (
    `[Contexto] Agora: ${fmtDateLong(today)} ${fmtTime(now)} (${today}). Amanhã: ${addDays(today, 1)}. ` +
    `Cliente: ${ctx.customer.name || "nome desconhecido"}, telefone ${ctx.customer.phone}. ` +
    (upcoming.length
      ? `Próximos agendamentos: ${upcoming
          .map((x) => `id ${x.id} ${x.serviceName} ${fmtDateTime(x.startAt)}${x.reminderSentAt ? " (lembrete já enviado, pedindo confirmação)" : ""}`)
          .join("; ")}.`
      : "Sem agendamentos futuros.")
  );
}

let client: Anthropic | null = null;

/** Para testes: troca o cliente da API. */
export function setAnthropicClient(c: Anthropic) {
  client = c;
}

/**
 * Roda a IA sobre o histórico da conversa e devolve a resposta em texto.
 * O histórico só recebe acréscimos; quem chama persiste `history` depois.
 */
export async function runAgent(
  ctx: AgentContext,
  history: Msg[],
  userText: string,
  now = new Date(),
): Promise<{ reply: string; history: Msg[] }> {
  client ??= new Anthropic();
  const system = await systemPrompt(ctx);
  const msgs: Msg[] = [
    ...history,
    { role: "user", content: `${await contextNote(ctx, now)}\n\n${userText}` },
  ];

  for (let i = 0; i < 10; i++) {
    const res = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      system,
      tools,
      messages: msgs,
      thinking: { type: "adaptive" },
      output_config: { effort: "low" },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      cache_control: { type: "ephemeral" },
    });
    msgs.push({ role: "assistant", content: res.content as Anthropic.Beta.BetaContentBlockParam[] });

    if (res.stop_reason === "refusal") {
      await ctx.onHandoff("A IA não conseguiu responder esta mensagem.");
      return { reply: "Vou pedir para alguém da equipe te responder, só um instante.", history: msgs };
    }
    if (res.stop_reason !== "tool_use") {
      const text = res.content
        .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
        .map((b) => b.text)
        .join("\n")
        .trim();
      return { reply: text, history: msgs };
    }

    const results: Anthropic.Beta.BetaToolResultBlockParam[] = [];
    for (const b of res.content) {
      if (b.type !== "tool_use") continue;
      let content: string;
      let isError = false;
      try {
        content = await runTool(ctx, b.name, b.input);
      } catch (e) {
        isError = true;
        content =
          e instanceof BookingError
            ? e.message
            : e instanceof z.ZodError
              ? `Parâmetros inválidos: ${e.message}`
              : "Erro interno ao consultar a agenda.";
        if (!(e instanceof BookingError) && !(e instanceof z.ZodError)) console.error("[ai:tool]", b.name, e);
      }
      results.push({ type: "tool_result", tool_use_id: b.id, content, is_error: isError });
    }
    msgs.push({ role: "user", content: results });
  }
  await ctx.onHandoff("A IA não concluiu o atendimento.");
  return { reply: "Vou pedir para alguém da equipe continuar com você.", history: msgs };
}
