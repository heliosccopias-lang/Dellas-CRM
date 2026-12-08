/* Selectors: todos os KPIs, totais e funis são calculados a partir dos dados. */
import { daysBetween } from '../lib/utils'
import type { AppState } from './index'
import type { Opportunity, OpportunityStage, PrintShop, SalesRep } from '../types'

const DAY = 86400000
const isOpen = (o: Opportunity) => o.stage !== 'won' && o.stage !== 'lost'
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString()
const inThisMonth = (iso: string, now = new Date()) => {
  const d = new Date(iso)
  return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
}

export const shopById = (s: AppState, id: string): PrintShop | undefined => s.printShops.find((p) => p.id === id)
export const repById = (s: AppState, id: string): SalesRep | undefined => s.reps.find((r) => r.id === id)

export function dashboardKpis(s: AppState) {
  const now = new Date()
  const active = s.printShops.filter((p) => p.status !== 'descartada')
  const newThisWeek = active.filter((p) => now.getTime() - new Date(p.createdAt).getTime() <= 7 * DAY).length
  const upcomingVisits = s.activities.filter((a) => a.type === 'visita' && !a.done && new Date(a.dueAt).getTime() >= now.getTime() - 12 * 3600_000)
  const visitsToday = upcomingVisits.filter((a) => sameDay(new Date(a.dueAt), now)).length
  const proposals = s.opportunities.filter((o) => o.stage === 'proposal')
  const won = s.opportunities.filter((o) => o.stage === 'won' && inThisMonth(o.expectedClose, now))
  const expiring = s.subscriptions
    .filter((x) => {
      const d = daysBetween(now, x.commitmentEndDate)
      return d >= 0 && d <= 30
    })
    .sort((a, b) => a.commitmentEndDate.localeCompare(b.commitmentEndDate))
  return {
    activeShops: active.length,
    newThisWeek,
    visits: upcomingVisits.length,
    visitsToday,
    proposalsCount: proposals.length,
    proposalsMrr: proposals.reduce((t, o) => t + o.monthlyValue, 0),
    wonCount: won.length,
    wonMrr: won.reduce((t, o) => t + o.monthlyValue, 0),
    expiring,
  }
}

/** Funil consolidado: Dossiê pronto · Contato · Visita · Proposta · Fechado/Ganho */
export function consolidatedFunnel(s: AppState) {
  const opp = (st: OpportunityStage) => s.opportunities.filter((o) => o.stage === st)
  const ready = s.dossiers.filter((d) => d.stage === 'dossier_ready')
  const sum = (l: Opportunity[]) => l.reduce((t, o) => t + o.monthlyValue, 0)
  return [
    { id: 'dossier', label: 'Dossiê pronto', count: ready.length, value: ready.reduce((t, d) => t + d.estimatedMonthlyValue, 0), color: 'var(--stage-1)' },
    { id: 'contact', label: 'Contato', count: opp('contact').length, value: sum(opp('contact')), color: 'var(--stage-2)' },
    { id: 'visit', label: 'Visita', count: opp('visit').length, value: sum(opp('visit')), color: 'var(--stage-3)' },
    { id: 'proposal', label: 'Proposta', count: opp('proposal').length, value: sum(opp('proposal')), color: 'var(--stage-4)' },
    { id: 'won', label: 'Fechado/Ganho', count: opp('won').length, value: sum(opp('won')), color: 'var(--stage-5)' },
  ]
}

export function operationAlerts(s: AppState) {
  const now = Date.now()
  const staleLeads = s.dossiers.filter((d) => {
    const shop = shopById(s, d.printShopId)
    return d.stage === 'dossier_ready' && shop?.origin === 'google_maps' && now - new Date(d.createdAt).getTime() >= 7 * DAY
  })
  const staleProposals = s.opportunities.filter((o) => {
    if (o.stage !== 'proposal') return false
    const last = o.history[o.history.length - 1]?.at ?? o.createdAt
    return now - new Date(last).getTime() >= 10 * DAY
  })
  const proposalsNoMove = s.opportunities.filter((o) => o.stage === 'proposal')
  const openTickets = s.tickets.filter((t) => t.status !== 'resolved')
  const lateTickets = openTickets.filter((t) => now - new Date(t.openedAt).getTime() > 48 * 3600_000)
  return { staleLeads, staleProposals, proposalsNoMove, openTickets, lateTickets }
}

export function pipelineKpis(s: AppState, list = s.opportunities) {
  const closed = list.filter((o) => o.stage === 'won' || o.stage === 'lost')
  const won = list.filter((o) => o.stage === 'won')
  const open = list.filter(isOpen)
  return {
    total: list.length,
    open: open.length,
    potentialMrr: open.reduce((t, o) => t + o.monthlyValue, 0),
    weightedMrr: open.reduce((t, o) => t + (o.monthlyValue * o.probability) / 100, 0),
    conversion: closed.length ? Math.round((won.length / closed.length) * 100) : 0,
    inProposal: list.filter((o) => o.stage === 'proposal').length,
    inProposalMrr: list.filter((o) => o.stage === 'proposal').reduce((t, o) => t + o.monthlyValue, 0),
  }
}

export function prospectingKpis(s: AppState) {
  const now = new Date()
  const monthDossiers = s.dossiers.filter((d) => inThisMonth(d.createdAt, now)).length
  const contacted = s.dossiers.filter((d) => d.stage === 'contacting' || d.stage === 'visit_scheduled').length
  const visits = s.dossiers.filter((d) => d.stage === 'visit_scheduled').length
  return {
    plans: s.plans.length,
    icps: s.icps.length,
    monthDossiers,
    totalDossiers: s.dossiers.length,
    contactToVisit: contacted ? Math.round((visits / contacted) * 100) : 0,
  }
}

export function postSalesKpis(s: AppState) {
  const now = new Date()
  const live = s.subscriptions
  const mrr = live.reduce((t, x) => t + x.monthlyValue, 0)
  const expiring = live.filter((x) => {
    const d = daysBetween(now, x.commitmentEndDate)
    return d >= 0 && d <= 30
  })
  const openTickets = s.tickets.filter((t) => t.status !== 'resolved')
  return { active: live.length, mrr, expiring: expiring.length, openTickets: openTickets.length, onboarding: live.filter((x) => x.status === 'onboarding').length }
}

/** Carga = oportunidades abertas + dossiês ativos sem oportunidade, por consultor comercial */
export function repLoad(s: AppState, rep: SalesRep) {
  const opps = s.opportunities.filter((o) => o.ownerId === rep.id && isOpen(o))
  const withOpp = new Set(s.opportunities.filter(isOpen).map((o) => o.dossierId).filter(Boolean))
  const dossiers = s.dossiers.filter((d) => {
    const shop = shopById(s, d.printShopId)
    return shop?.ownerId === rep.id && (d.stage === 'dossier_ready' || d.stage === 'contacting') && !withOpp.has(d.id)
  })
  const items = opps.length + dossiers.length
  return {
    opportunities: opps.length,
    dossiers: dossiers.length,
    items,
    pipelineMrr: opps.reduce((t, o) => t + o.monthlyValue, 0),
    pct: Math.round((items / rep.capacity) * 100),
  }
}

export function repPerformance(s: AppState, rep: SalesRep) {
  const mine = s.opportunities.filter((o) => o.ownerId === rep.id)
  const won = mine.filter((o) => o.stage === 'won')
  const lost = mine.filter((o) => o.stage === 'lost')
  const closed = won.length + lost.length
  // mistura a taxa histórica do consultor (peso 10) com o que está no funil atual
  const funnelRate = closed ? (won.length / closed) * 100 : rep.conversionRate
  const conversion = Math.round((rep.conversionRate * 10 + funnelRate * closed) / (10 + closed))
  const lossRate = 100 - conversion
  return {
    conversion: Math.min(100, Math.max(0, conversion)),
    mrrClosed: rep.mrrClosed + won.reduce((t, o) => t + o.monthlyValue, 0),
    lossRate: Math.min(100, Math.max(0, lossRate)),
    lostReasons: lost.map((o) => o.lostReason).filter(Boolean) as string[],
    open: mine.filter(isOpen).length,
  }
}

/** Funil do ciclo comercial para Gestão de Vendas */
export function managementFunnel(s: AppState) {
  const dossiers = s.dossiers.length
  const contacts = s.opportunities.length + s.dossiers.filter((d) => d.stage === 'contacting').length
  const visits = s.opportunities.filter((o) => ['visit', 'proposal', 'won', 'lost'].includes(o.stage) && (o.stage !== 'lost' || o.history.some((h) => /visita/i.test(h.text)))).length
  const proposals = s.opportunities.filter((o) => o.stage === 'proposal' || o.stage === 'won' || o.proposalId).length
  const won = s.opportunities.filter((o) => o.stage === 'won').length
  const active = s.subscriptions.length
  const steps = [
    { label: 'Dossiês IA gerados', count: dossiers },
    { label: 'Contatos feitos', count: contacts },
    { label: 'Visitas realizadas', count: visits },
    { label: 'Propostas enviadas', count: proposals },
    { label: 'Fechado/Ganho', count: won },
    { label: 'Assinaturas ativas', count: active },
  ]
  const base = Math.max(1, steps[0].count, ...steps.map((x) => x.count))
  return steps.map((x) => ({ ...x, pct: Math.round((x.count / base) * 100) }))
}

export function avgDaysToVisit(s: AppState): number {
  const withVisit = s.opportunities.filter((o) => o.visitAt)
  if (!withVisit.length) return 0
  return Math.round(withVisit.reduce((t, o) => t + Math.max(0, daysBetween(o.createdAt, o.visitAt!)), 0) / withVisit.length)
}
