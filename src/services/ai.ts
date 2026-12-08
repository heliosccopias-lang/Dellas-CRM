/* Camada de IA isolada. Nesta fase é um MOCK com atraso de 1–2 s.
   Para usar uma API real (Claude ou Gemini), implemente `AiProvider` e troque `provider` abaixo. */
import { PLANS } from '../data/seed'
import type { PlanId, PrintShop, ProspectDossier } from '../types'

export interface DossierDraft {
  suggestedPlanId: PlanId
  icpScore: number
  profile: string
  pains: string[]
  pitch: string
}

export interface AiProvider {
  generateDossier(shop: PrintShop): Promise<DossierDraft>
  diagnoseRep(input: { name: string; conversion: number; loadPct: number; lostReasons: string[] }): Promise<string>
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

const mockProvider: AiProvider = {
  async generateDossier(shop) {
    await wait(1000 + Math.random() * 1000)
    const plan: PlanId = shop.units >= 3 ? 'rede' : shop.type === 'offset_digital' || shop.type === 'comunicacao_visual' || shop.type === 'etiquetas_rotulos' ? 'profissional' : 'basico'
    const rating = shop.googleRating ?? 4
    const icp = Math.min(97, Math.round(50 + (rating - 3.5) * 18 + (plan === 'basico' ? 6 : 14) + Math.min(10, (shop.googleReviews ?? 0) / 25)))
    const planName = PLANS.find((p) => p.id === plan)!.name
    return {
      suggestedPlanId: plan,
      icpScore: icp,
      profile: `${shop.name} fica em ${shop.neighborhood}, ${shop.city}/SP. ${shop.units > 1 ? `Opera ${shop.units} unidades.` : 'Opera 1 unidade.'} ${shop.googleRating ? `Nota ${shop.googleRating.toLocaleString('pt-BR')} no Google com ${shop.googleReviews} avaliações — bom volume de clientes de balcão.` : ''}`.trim(),
      pains: [
        'Pedidos e prazos controlados no caderno, planilha ou WhatsApp',
        'Clientes esquecem retiradas e entregas — sem lembrete automático',
        plan === 'basico' ? 'Cobrança manual por Pix, sem saber quem já pagou' : 'Clientes PJ pagam com atraso e a inadimplência não é acompanhada',
      ],
      pitch: `Plano ${planName}: mostrar na visita como o Agenda Fit organiza a agenda de pedidos e cobra automaticamente — começar pelo problema de retiradas esquecidas, que o dono sente no dia a dia.`,
    }
  },
  async diagnoseRep({ name, conversion, loadPct, lostReasons }) {
    await wait(900)
    if (loadPct > 100) return `${name} está com ${loadPct}% da capacidade: leads do Google Maps esfriam antes do primeiro contato. Reatribua parte dos dossiês prontos.`
    if (conversion < 25) return `${name} converte ${conversion}%. Perdas por "${lostReasons[0] ?? 'preço'}": vale uma visita acompanhada para reforçar a demonstração.`
    return `${name} está dentro da média. Manter ritmo de visitas agrupadas por cidade.`
  },
}

export const provider: AiProvider = mockProvider

export async function generateDossierFor(shop: PrintShop): Promise<Omit<ProspectDossier, 'id' | 'stage' | 'createdAt'>> {
  const d = await provider.generateDossier(shop)
  const plan = PLANS.find((p) => p.id === d.suggestedPlanId)!
  return {
    ...d,
    printShopId: shop.id,
    decisionMaker: shop.mainContact,
    estimatedMonthlyValue: plan.perUnit ? plan.monthlyPrice * Math.max(shop.units, plan.minUnits ?? 1) : plan.monthlyPrice,
  }
}
