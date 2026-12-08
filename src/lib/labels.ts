import type {
  ActivityType,
  DossierStage,
  LeadOrigin,
  OpportunityStage,
  PlanId,
  PrintShopStatus,
  PrintShopType,
  ProposalStatus,
  SubscriptionStatus,
  TicketPriority,
  TicketStatus,
} from '../types'

export const SYSTEM_NAME = 'SCsync CRM'
export const PRODUCT_NAME = 'Agenda Fit'

export const printShopTypeLabel: Record<PrintShopType, string> = {
  grafica_rapida: 'Gráfica rápida',
  offset_digital: 'Offset / digital',
  comunicacao_visual: 'Comunicação visual',
  copiadora: 'Copiadora',
  etiquetas_rotulos: 'Etiquetas & rótulos',
}

export const originLabel: Record<LeadOrigin, string> = {
  google_maps: 'Google Maps',
  indicacao: 'Indicação',
  site: 'Site',
  porta_a_porta: 'Porta a porta',
  evento: 'Evento',
}

export const printShopStatusLabel: Record<PrintShopStatus, string> = {
  prospect: 'Prospect',
  em_negociacao: 'Em negociação',
  cliente: 'Cliente',
  descartada: 'Descartada',
}

export const planLabel: Record<PlanId, string> = {
  basico: 'Básico',
  profissional: 'Profissional',
  rede: 'Rede',
}

export const OPPORTUNITY_STAGES: Array<{ id: OpportunityStage; label: string; color: string }> = [
  { id: 'contact', label: 'Contato', color: 'var(--stage-1)' },
  { id: 'visit', label: 'Visita', color: 'var(--stage-2)' },
  { id: 'proposal', label: 'Proposta', color: 'var(--stage-3)' },
  { id: 'won', label: 'Fechado (Ganho)', color: 'var(--stage-5)' },
  { id: 'lost', label: 'Fechado (Perdido)', color: 'var(--danger)' },
]
export const stageLabel = Object.fromEntries(OPPORTUNITY_STAGES.map((s) => [s.id, s.label])) as Record<OpportunityStage, string>
export const stageColor = Object.fromEntries(OPPORTUNITY_STAGES.map((s) => [s.id, s.color])) as Record<OpportunityStage, string>

/** Probabilidade padrão ao mover de etapa */
export const stageDefaultProbability: Record<OpportunityStage, number> = {
  contact: 25,
  visit: 50,
  proposal: 70,
  won: 100,
  lost: 0,
}

export const DOSSIER_STAGES: Array<{ id: DossierStage; label: string; color: string }> = [
  { id: 'dossier_ready', label: '1. Dossiê pronto', color: 'var(--stage-1)' },
  { id: 'contacting', label: '2. Em contato', color: 'var(--stage-2)' },
  { id: 'visit_scheduled', label: '3. Visita marcada', color: 'var(--stage-4)' },
  { id: 'discarded', label: '4. Descartado', color: 'var(--danger)' },
]

export const proposalStatusLabel: Record<ProposalStatus, string> = {
  draft: 'Rascunho pronto',
  sent: 'Enviada',
  signing: 'Em assinatura',
  signed: 'Assinada',
  expired: 'Expirada',
}

export const subscriptionStatusLabel: Record<SubscriptionStatus, string> = {
  active: 'Ativa',
  onboarding: 'Em implantação',
  renewing: 'Em renovação',
  ticket_open: 'Chamado aberto',
}

export const priorityLabel: Record<TicketPriority, string> = { high: 'Alta', medium: 'Média', low: 'Baixa' }
export const ticketStatusLabel: Record<TicketStatus, string> = { open: 'Aberto', in_progress: 'Em atendimento', resolved: 'Resolvido' }

export const activityTypeLabel: Record<ActivityType, string> = {
  ligacao: 'Ligação',
  visita: 'Visita',
  follow_up: 'Follow-up',
  tarefa: 'Tarefa',
}

export const CITIES = [
  'São Caetano do Sul',
  'Santo André',
  'São Bernardo do Campo',
  'Diadema',
  'Mauá',
  'Ribeirão Pires',
  'Rio Grande da Serra',
  'São Paulo',
]

export const options = <T extends string>(rec: Record<T, string>) =>
  (Object.entries(rec) as Array<[T, string]>).map(([value, label]) => ({ value, label }))
