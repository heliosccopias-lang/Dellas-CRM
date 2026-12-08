import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { createSeed, type SeedData } from '../data/seed'
import { planLabel, stageDefaultProbability, stageLabel } from '../lib/labels'
import { uid } from '../lib/utils'
import type {
  Activity,
  DossierStage,
  Opportunity,
  OpportunityStage,
  Plan,
  PlanId,
  PrintShop,
  Proposal,
  ProspectDossier,
  Subscription,
  Ticket,
} from '../types'

export interface AppState extends SeedData {
  // sessão
  loggedIn: boolean
  currentUserId: string
  tenantId: string
  // interface
  sidebarCollapsed: boolean
  login: (tenantId: string) => void
  logout: () => void
  setTenant: (id: string) => void
  toggleSidebar: () => void

  // gráficas
  upsertPrintShop: (p: PrintShop) => void
  deletePrintShop: (id: string) => void

  // prospecção
  upsertDossier: (d: ProspectDossier) => void
  moveDossier: (id: string, stage: DossierStage) => void
  /** "Marcar Visita & Avançar CRM": cria oportunidade na etapa Visita */
  advanceDossierToCrm: (id: string, visitAt: string) => Opportunity

  // oportunidades
  upsertOpportunity: (o: Opportunity) => void
  deleteOpportunity: (id: string) => void
  /** Move de etapa. Ao ganhar, cria assinatura automaticamente; retorna a assinatura criada (se houver). */
  moveOpportunity: (id: string, stage: OpportunityStage, lostReason?: string) => Subscription | undefined
  ensureProposal: (opportunityId: string) => Proposal
  updateProposal: (p: Proposal) => void

  // pós-venda
  upsertSubscription: (s: Subscription) => void
  deleteSubscription: (id: string) => void
  upsertTicket: (t: Ticket) => void
  deleteTicket: (id: string) => void

  // atividades
  upsertActivity: (a: Activity) => void
  deleteActivity: (id: string) => void
  toggleActivity: (id: string) => void

  // configurações
  updatePlan: (p: Plan) => void
  resetData: () => void
}

const upsert = <T extends { id: string }>(list: T[], item: T): T[] =>
  list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [item, ...list]

export function planPrice(plans: Plan[], planId: PlanId, units: number): number {
  const p = plans.find((x) => x.id === planId)
  if (!p) return 0
  return p.perUnit ? p.monthlyPrice * Math.max(units, p.minUnits ?? 1) : p.monthlyPrice
}

export function nextOpportunityId(list: Opportunity[]): string {
  const max = list.reduce((m, o) => Math.max(m, Number(o.id.replace(/\D/g, '')) || 0), 100)
  return `OPT-${max + 1}`
}

function nextSubscriptionId(list: Subscription[]): string {
  const year = new Date().getFullYear()
  const max = list.reduce((m, s) => Math.max(m, Number(s.id.split('-').pop()) || 0), 0)
  return `ASS-${year}-${String(max + 1).padStart(3, '0')}`
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...createSeed(),
      loggedIn: false,
      currentUserId: 'r1',
      tenantId: 't1',
      sidebarCollapsed: false,

      login: (tenantId) => set({ loggedIn: true, tenantId }),
      logout: () => set({ loggedIn: false }),
      setTenant: (tenantId) => set({ tenantId }),
      toggleSidebar: () => set({ sidebarCollapsed: !get().sidebarCollapsed }),

      upsertPrintShop: (p) => set({ printShops: upsert(get().printShops, p) }),
      deletePrintShop: (id) =>
        set({
          printShops: get().printShops.filter((p) => p.id !== id),
          dossiers: get().dossiers.filter((d) => d.printShopId !== id),
          opportunities: get().opportunities.filter((o) => o.printShopId !== id),
          activities: get().activities.filter((a) => a.printShopId !== id),
        }),

      upsertDossier: (d) => set({ dossiers: upsert(get().dossiers, d) }),
      moveDossier: (id, stage) => {
        const d = get().dossiers.find((x) => x.id === id)
        set({ dossiers: get().dossiers.map((x) => (x.id === id ? { ...x, stage } : x)) })
        if (d && stage === 'discarded') {
          set({ printShops: get().printShops.map((p) => (p.id === d.printShopId ? { ...p, status: 'descartada' } : p)) })
        }
      },
      advanceDossierToCrm: (id, visitAt) => {
        const s = get()
        const d = s.dossiers.find((x) => x.id === id)!
        const shop = s.printShops.find((p) => p.id === d.printShopId)!
        const existing = s.opportunities.find((o) => o.dossierId === id && o.stage !== 'won' && o.stage !== 'lost')
        const me = s.reps.find((r) => r.id === s.currentUserId)
        const entry = { id: uid('h'), at: new Date().toISOString(), text: 'Visita marcada a partir do Dossiê IA', by: me?.name }
        const opp: Opportunity = existing
          ? { ...existing, stage: 'visit', visitAt, probability: Math.max(existing.probability, 50), history: [...existing.history, entry] }
          : {
              id: nextOpportunityId(s.opportunities),
              printShopId: shop.id,
              planId: d.suggestedPlanId,
              units: shop.units,
              monthlyValue: planPrice(s.plans, d.suggestedPlanId, shop.units),
              probability: 50,
              ownerId: shop.ownerId,
              expectedClose: new Date(Date.now() + 21 * 86400000).toISOString(),
              visitAt,
              stage: 'visit',
              dossierId: d.id,
              history: [entry],
              createdAt: new Date().toISOString(),
            }
        const activity: Activity = {
          id: uid('a'),
          title: 'Visita — demonstração do Agenda Fit',
          type: 'visita',
          printShopId: shop.id,
          ownerId: shop.ownerId,
          dueAt: visitAt,
          priority: 'high',
          done: false,
        }
        set({
          opportunities: upsert(s.opportunities, opp),
          dossiers: s.dossiers.map((x) => (x.id === id ? { ...x, stage: 'visit_scheduled' } : x)),
          printShops: s.printShops.map((p) => (p.id === shop.id && p.status === 'prospect' ? { ...p, status: 'em_negociacao' } : p)),
          activities: [activity, ...s.activities],
        })
        return opp
      },

      upsertOpportunity: (o) => set({ opportunities: upsert(get().opportunities, o) }),
      deleteOpportunity: (id) =>
        set({
          opportunities: get().opportunities.filter((o) => o.id !== id),
          proposals: get().proposals.filter((p) => p.opportunityId !== id),
        }),
      moveOpportunity: (id, stage, lostReason) => {
        const s = get()
        const o = s.opportunities.find((x) => x.id === id)
        if (!o || o.stage === stage) return undefined
        const me = s.reps.find((r) => r.id === s.currentUserId)
        const updated: Opportunity = {
          ...o,
          stage,
          probability: stageDefaultProbability[stage] > o.probability || stage === 'won' || stage === 'lost' ? stageDefaultProbability[stage] : o.probability,
          lostReason: stage === 'lost' ? lostReason ?? o.lostReason ?? 'Não informado' : undefined,
          expectedClose: stage === 'won' || stage === 'lost' ? new Date().toISOString() : o.expectedClose,
          history: [...o.history, { id: uid('h'), at: new Date().toISOString(), text: `Movida para "${stageLabel[stage]}"`, by: me?.name }],
        }
        let created: Subscription | undefined
        let subscriptions = s.subscriptions
        let printShops = s.printShops
        if (stage === 'won' && !s.subscriptions.some((x) => x.printShopId === o.printShopId && x.planId === o.planId && x.status !== 'renewing')) {
          const start = new Date()
          const end = new Date(start)
          end.setFullYear(end.getFullYear() + 1)
          created = {
            id: nextSubscriptionId(s.subscriptions),
            printShopId: o.printShopId,
            planId: o.planId,
            units: o.units,
            monthlyValue: o.monthlyValue,
            startDate: start.toISOString(),
            commitmentEndDate: end.toISOString(),
            status: 'onboarding',
          }
          subscriptions = [created, ...s.subscriptions]
          updated.history.push({ id: uid('h'), at: new Date().toISOString(), text: `Assinatura ${created.id} (${planLabel[o.planId]}) criada em Pós-Venda` })
        }
        if (stage === 'won') printShops = printShops.map((p) => (p.id === o.printShopId ? { ...p, status: 'cliente' } : p))
        set({ opportunities: upsert(s.opportunities, updated), subscriptions, printShops })
        return created
      },
      ensureProposal: (opportunityId) => {
        const s = get()
        const o = s.opportunities.find((x) => x.id === opportunityId)!
        const existing = s.proposals.find((p) => p.opportunityId === opportunityId)
        if (existing) return existing
        const p: Proposal = {
          id: `PRP-${o.id.replace(/\D/g, '')}`,
          opportunityId,
          planId: o.planId,
          units: o.units,
          scope: [
            'Agenda Fit: agenda de pedidos, retiradas e entregas',
            'Cobrança por Pix e boleto com lembretes automáticos',
            'Implantação remota e treinamento da equipe (2 sessões)',
            'Suporte por WhatsApp em horário comercial',
            ...(o.planId !== 'basico' ? ['Cobrança recorrente de clientes PJ e controle de inadimplência'] : []),
            ...(o.planId === 'rede' ? ['Painel consolidado multiunidade'] : []),
          ],
          monthlyValue: o.monthlyValue,
          paymentTerms: 'Mensal, boleto ou Pix, vencimento dia 10 · fidelidade de 12 meses',
          validityDays: 15,
          status: 'draft',
          createdAt: new Date().toISOString(),
        }
        set({ proposals: [p, ...s.proposals], opportunities: s.opportunities.map((x) => (x.id === o.id ? { ...x, proposalId: p.id } : x)) })
        return p
      },
      updateProposal: (p) => set({ proposals: upsert(get().proposals, p) }),

      upsertSubscription: (sub) => set({ subscriptions: upsert(get().subscriptions, sub) }),
      deleteSubscription: (id) =>
        set({ subscriptions: get().subscriptions.filter((x) => x.id !== id), tickets: get().tickets.filter((t) => t.subscriptionId !== id) }),
      upsertTicket: (t) => set({ tickets: upsert(get().tickets, t) }),
      deleteTicket: (id) => set({ tickets: get().tickets.filter((t) => t.id !== id) }),

      upsertActivity: (a) => set({ activities: upsert(get().activities, a) }),
      deleteActivity: (id) => set({ activities: get().activities.filter((a) => a.id !== id) }),
      toggleActivity: (id) => set({ activities: get().activities.map((a) => (a.id === id ? { ...a, done: !a.done } : a)) }),

      updatePlan: (p) => set({ plans: upsert(get().plans, p) }),
      resetData: () => set({ ...createSeed() }),
    }),
    {
      name: 'scsync-crm',
      version: 1,
      partialize: (s) => Object.fromEntries(Object.entries(s).filter(([, v]) => typeof v !== 'function')) as Partial<AppState>,
    },
  ),
)
