export type NavigationTab =
  | 'dashboard'
  | 'prospecting'
  | 'crm_pipeline'
  | 'clients'
  | 'proposals'
  | 'post_sales'
  | 'tickets'
  | 'management'
  | 'activities'
  | 'settings'

export type PrintShopType = 'grafica_rapida' | 'offset_digital' | 'comunicacao_visual' | 'copiadora' | 'etiquetas_rotulos'
export type PlanId = 'basico' | 'profissional' | 'rede'
export type LeadOrigin = 'google_maps' | 'indicacao' | 'site' | 'porta_a_porta' | 'evento'
export type PrintShopStatus = 'prospect' | 'em_negociacao' | 'cliente' | 'descartada'

export interface Tenant {
  id: string
  name: string
  segment: string
  location: string
  salesRepsCount: number
  logoUrl?: string
}

export interface SalesRep {
  id: string
  name: string
  email: string
  avatarUrl?: string
  role: string
  dealsWon: number
  mrrClosed: number
  targetMonthlyMrr: number
  conversionRate: number
  /** Capacidade de oportunidades abertas simultâneas */
  capacity: number
  isManager?: boolean
  /** comercial = entra na carga e no comparativo de vendas; pos_venda = implantação/suporte */
  team: 'comercial' | 'pos_venda'
}

export interface Plan {
  id: PlanId
  name: string
  description: string
  monthlyPrice: number
  /** Para o plano Rede: preço por unidade, mínimo de unidades */
  perUnit?: boolean
  minUnits?: number
  features: string[]
}

export interface ICP {
  id: string
  planId: PlanId
  criteria: string[]
}

export interface Contact {
  name: string
  role: string
  phone: string
  whatsapp?: string
  email: string
}

export interface PrintShop {
  id: string
  name: string
  cnpj: string
  type: PrintShopType
  units: number
  city: string
  neighborhood: string
  state: string
  address: string
  website?: string
  instagram?: string
  googleMapsUrl?: string
  googleRating?: number
  googleReviews?: number
  origin: LeadOrigin
  ownerId: string
  status: PrintShopStatus
  mainContact: Contact
  createdAt: string
}

export type DossierStage = 'dossier_ready' | 'contacting' | 'visit_scheduled' | 'discarded'

export interface ProspectDossier {
  id: string
  printShopId: string
  suggestedPlanId: PlanId
  icpScore: number
  stage: DossierStage
  profile: string
  pains: string[]
  pitch: string
  decisionMaker: Contact
  estimatedMonthlyValue: number
  createdAt: string
}

export type OpportunityStage = 'contact' | 'visit' | 'proposal' | 'won' | 'lost'

export interface HistoryEntry {
  id: string
  at: string
  text: string
  by?: string
}

export interface Opportunity {
  id: string
  printShopId: string
  planId: PlanId
  units: number
  monthlyValue: number
  probability: number
  ownerId: string
  expectedClose: string
  visitAt?: string
  stage: OpportunityStage
  lostReason?: string
  dossierId?: string
  proposalId?: string
  history: HistoryEntry[]
  createdAt: string
}

export type ProposalStatus = 'draft' | 'sent' | 'signing' | 'signed' | 'expired'

export interface Proposal {
  id: string
  opportunityId: string
  planId: PlanId
  units: number
  scope: string[]
  monthlyValue: number
  paymentTerms: string
  validityDays: number
  status: ProposalStatus
  createdAt: string
}

export type SubscriptionStatus = 'active' | 'onboarding' | 'renewing' | 'ticket_open'

export interface Subscription {
  id: string
  printShopId: string
  planId: PlanId
  units: number
  monthlyValue: number
  startDate: string
  commitmentEndDate: string
  status: SubscriptionStatus
}

export type TicketPriority = 'high' | 'medium' | 'low'
export type TicketStatus = 'open' | 'in_progress' | 'resolved'

export interface Ticket {
  id: string
  subscriptionId: string
  printShopId: string
  title: string
  priority: TicketPriority
  openedAt: string
  ownerId: string
  status: TicketStatus
}

export type ActivityType = 'ligacao' | 'visita' | 'follow_up' | 'tarefa'

export interface Activity {
  id: string
  title: string
  type: ActivityType
  printShopId: string
  ownerId: string
  dueAt: string
  priority: 'high' | 'medium' | 'low'
  done: boolean
}
