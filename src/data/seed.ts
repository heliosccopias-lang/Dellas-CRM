/* Dados de demonstração do SCsync CRM.
   TODAS as gráficas, CNPJs, telefones, e-mails e pessoas abaixo são FICTÍCIOS.
   Datas são relativas ao momento em que os dados são criados, para a demo sempre parecer "atual". */
import type {
  Activity,
  ICP,
  Opportunity,
  Plan,
  PrintShop,
  PrintShopType,
  Proposal,
  ProspectDossier,
  SalesRep,
  Subscription,
  Tenant,
  Ticket,
} from '../types'

export interface SeedData {
  tenants: Tenant[]
  reps: SalesRep[]
  plans: Plan[]
  icps: ICP[]
  printShops: PrintShop[]
  dossiers: ProspectDossier[]
  opportunities: Opportunity[]
  proposals: Proposal[]
  subscriptions: Subscription[]
  tickets: Ticket[]
  activities: Activity[]
}

/** Data relativa: dias a partir de hoje, com hora opcional */
function rel(days: number, hour = 9, minute = 0): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  d.setHours(hour, minute, 0, 0)
  return d.toISOString()
}
const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString()

export const PLANS: Plan[] = [
  {
    id: 'basico',
    name: 'Básico',
    description: 'Para a gráfica rápida ou copiadora de uma loja só.',
    monthlyPrice: 249,
    features: ['1 unidade', 'Agenda de pedidos, retiradas e entregas', 'Lembretes automáticos por WhatsApp', 'Cobrança por Pix e boleto'],
  },
  {
    id: 'profissional',
    name: 'Profissional',
    description: 'Para gráficas com produção, equipe externa e clientes empresa recorrentes.',
    monthlyPrice: 399,
    features: [
      'Tudo do Básico',
      'Cobrança recorrente de clientes PJ',
      'Controle de inadimplência',
      'Agenda de instalação / equipe externa',
      'Relatórios de produção e recebimentos',
    ],
  },
  {
    id: 'rede',
    name: 'Rede',
    description: 'Para redes e franquias com 3 ou mais unidades.',
    monthlyPrice: 349,
    perUnit: true,
    minUnits: 3,
    features: ['Tudo do Profissional', 'Painel consolidado multiunidade', 'Preço por unidade (mín. 3)', 'Gerente de conta dedicado'],
  },
]

export const ICPS: ICP[] = [
  { id: 'icp-basico', planId: 'basico', criteria: ['Gráfica rápida ou copiadora', '1 loja', 'Até 5 funcionários', 'Pedidos e retiradas controlados no caderno ou WhatsApp'] },
  {
    id: 'icp-profissional',
    planId: 'profissional',
    criteria: ['Offset/digital ou comunicação visual', '6 a 30 funcionários', 'Clientes PJ recorrentes (faturamento mensal)', 'Entregas ou instalações agendadas'],
  },
  { id: 'icp-rede', planId: 'rede', criteria: ['3 ou mais unidades ou franquia', 'Gerente por unidade', 'Precisa de visão consolidada de agenda e cobrança'] },
]

const reps: SalesRep[] = [
  { id: 'r1', name: 'Patrícia Nogueira', email: 'patricia.nogueira@exemplo.com.br', role: 'Gestora comercial · Closer', dealsWon: 14, mrrClosed: 6230, targetMonthlyMrr: 3000, conversionRate: 38, capacity: 8, isManager: true, team: 'comercial' },
  { id: 'r2', name: 'Diego Martins', email: 'diego.martins@exemplo.com.br', role: 'SDR sênior', dealsWon: 6, mrrClosed: 1894, targetMonthlyMrr: 1600, conversionRate: 14, capacity: 5, team: 'comercial' },
  { id: 'r3', name: 'Renata Alves', email: 'renata.alves@exemplo.com.br', role: 'Executiva de contas · Visitas', dealsWon: 11, mrrClosed: 4140, targetMonthlyMrr: 2400, conversionRate: 41, capacity: 6, team: 'comercial' },
  { id: 'r6', name: 'Lucas Ferraz', email: 'lucas.ferraz@exemplo.com.br', role: 'SDR júnior', dealsWon: 3, mrrClosed: 747, targetMonthlyMrr: 1200, conversionRate: 22, capacity: 6, team: 'comercial' },
  { id: 'r4', name: 'Felipe Rocha', email: 'felipe.rocha@exemplo.com.br', role: 'Implantação & treinamento', dealsWon: 0, mrrClosed: 0, targetMonthlyMrr: 0, conversionRate: 0, capacity: 6, team: 'pos_venda' },
  { id: 'r5', name: 'Bruna Teixeira', email: 'bruna.teixeira@exemplo.com.br', role: 'Suporte ao cliente', dealsWon: 0, mrrClosed: 0, targetMonthlyMrr: 0, conversionRate: 0, capacity: 8, team: 'pos_venda' },
]

type ShopInput = Omit<PrintShop, 'state' | 'googleMapsUrl' | 'createdAt' | 'mainContact'> & {
  contact: [name: string, role: string]
  phone: string
  createdDaysAgo: number
}

function shop(i: ShopInput): PrintShop {
  const { contact, phone, createdDaysAgo, ...rest } = i
  const first = contact[0].replace(/^(Sr\.|Sra\.)\s*/, '').split(' ')[0].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  return {
    ...rest,
    state: 'SP',
    googleMapsUrl: i.origin === 'google_maps' ? `https://www.google.com/maps/search/${encodeURIComponent(`${i.name} ${i.city}`)}` : undefined,
    createdAt: rel(-createdDaysAgo),
    mainContact: { name: contact[0], role: contact[1], phone, whatsapp: phone, email: `${first}@exemplo.com.br` },
  }
}

const printShops: PrintShop[] = [
  shop({ id: 'ps1', name: 'Gráfica Ponto Certo', cnpj: '12.345.678/0001-01', type: 'grafica_rapida', units: 1, city: 'São Caetano do Sul', neighborhood: 'Centro', address: 'Rua Fictícia das Flores, 120', googleRating: 4.7, googleReviews: 212, origin: 'google_maps', ownerId: 'r3', status: 'cliente', contact: ['Sr. Antônio Ribeiro', 'Dono'], phone: '(11) 99000-0101', createdDaysAgo: 340, website: 'pontocerto.exemplo.com.br' }),
  shop({ id: 'ps2', name: 'Expressa Print ABC', cnpj: '23.456.789/0001-02', type: 'grafica_rapida', units: 1, city: 'Santo André', neighborhood: 'Vila Assunção', address: 'Av. Exemplo, 455', googleRating: 4.5, googleReviews: 98, origin: 'google_maps', ownerId: 'r3', status: 'em_negociacao', contact: ['Márcio Tavares', 'Dono'], phone: '(11) 99000-0102', createdDaysAgo: 30 }),
  shop({ id: 'ps3', name: 'Gráfica Digital Rudge', cnpj: '34.567.890/0001-03', type: 'offset_digital', units: 1, city: 'São Bernardo do Campo', neighborhood: 'Rudge Ramos', address: 'Rua Modelo, 87', googleRating: 4.6, googleReviews: 154, origin: 'google_maps', ownerId: 'r2', status: 'em_negociacao', contact: ['Juliana Prado', 'Gerente da unidade'], phone: '(11) 99000-0103', createdDaysAgo: 21, website: 'digitalrudge.exemplo.com.br' }),
  shop({ id: 'ps4', name: 'Copiadora Central Diadema', cnpj: '45.678.901/0001-04', type: 'copiadora', units: 1, city: 'Diadema', neighborhood: 'Centro', address: 'Rua Demonstração, 12', googleRating: 4.2, googleReviews: 61, origin: 'porta_a_porta', ownerId: 'r6', status: 'em_negociacao', contact: ['Sr. Edson Lima', 'Dono'], phone: '(11) 99000-0104', createdDaysAgo: 12 }),
  shop({ id: 'ps5', name: 'Mauá Gráfica & Brindes', cnpj: '56.789.012/0001-05', type: 'grafica_rapida', units: 1, city: 'Mauá', neighborhood: 'Centro', address: 'Av. Teste, 300', googleRating: 4.3, googleReviews: 77, origin: 'google_maps', ownerId: 'r2', status: 'prospect', contact: ['Dono ou gerente — a identificar', 'Dono'], phone: '(11) 99000-0105', createdDaysAgo: 6 }),
  shop({ id: 'ps6', name: 'Visual Sinal Comunicação Visual', cnpj: '67.890.123/0001-06', type: 'comunicacao_visual', units: 1, city: 'Santo André', neighborhood: 'Jardim', address: 'Rua Amostra, 940', googleRating: 4.8, googleReviews: 133, origin: 'indicacao', ownerId: 'r3', status: 'em_negociacao', contact: ['Rodrigo Saldanha', 'Dono'], phone: '(11) 99000-0106', createdDaysAgo: 18 }),
  shop({ id: 'ps7', name: 'Etiquetas Ipiranga Rótulos', cnpj: '78.901.234/0001-07', type: 'etiquetas_rotulos', units: 1, city: 'São Paulo', neighborhood: 'Ipiranga', address: 'Rua Protótipo, 51', googleRating: 4.4, googleReviews: 45, origin: 'site', ownerId: 'r1', status: 'cliente', contact: ['Helena Costa', 'Gerente da unidade'], phone: '(11) 99000-0107', createdDaysAgo: 200 }),
  shop({ id: 'ps8', name: 'Gráfica Rápida Mooca Express', cnpj: '89.012.345/0001-08', type: 'grafica_rapida', units: 1, city: 'São Paulo', neighborhood: 'Mooca', address: 'Rua Simulada, 230', googleRating: 4.6, googleReviews: 188, origin: 'google_maps', ownerId: 'r3', status: 'cliente', contact: ['Paulo Sérgio Andrade', 'Dono'], phone: '(11) 99000-0108', createdDaysAgo: 40 }),
  shop({ id: 'ps9', name: 'Offset Prudente', cnpj: '90.123.456/0001-09', type: 'offset_digital', units: 1, city: 'São Paulo', neighborhood: 'Vila Prudente', address: 'Av. Hipotética, 1.010', googleRating: 4.5, googleReviews: 90, origin: 'evento', ownerId: 'r1', status: 'cliente', contact: ['Sra. Vera Lúcia Moraes', 'Dona'], phone: '(11) 99000-0109', createdDaysAgo: 380 }),
  shop({ id: 'ps10', name: 'Rede PrintMais ABC', cnpj: '01.234.567/0001-10', type: 'grafica_rapida', units: 4, city: 'Santo André', neighborhood: 'Centro', address: 'Rua Ilustrativa, 77 (matriz)', googleRating: 4.4, googleReviews: 520, origin: 'indicacao', ownerId: 'r1', status: 'em_negociacao', contact: ['Cláudia Menezes', 'Gerente da unidade Santo André'], phone: '(11) 99000-0110', createdDaysAgo: 25, website: 'printmais.exemplo.com.br' }),
  shop({ id: 'ps11', name: 'Gráfica Serra Print', cnpj: '11.222.333/0001-11', type: 'grafica_rapida', units: 1, city: 'Ribeirão Pires', neighborhood: 'Centro Alto', address: 'Rua Fictícia, 15', googleRating: 4.1, googleReviews: 32, origin: 'google_maps', ownerId: 'r2', status: 'prospect', contact: ['Dono ou gerente — a identificar', 'Dono'], phone: '(11) 99000-0111', createdDaysAgo: 10 }),
  shop({ id: 'ps12', name: 'Impressos Barcelona', cnpj: '22.333.444/0001-12', type: 'grafica_rapida', units: 1, city: 'São Caetano do Sul', neighborhood: 'Barcelona', address: 'Rua Exemplar, 402', googleRating: 4.6, googleReviews: 74, origin: 'google_maps', ownerId: 'r3', status: 'cliente', contact: ['Fábio Nakamura', 'Dono'], phone: '(11) 99000-0112', createdDaysAgo: 160 }),
  shop({ id: 'ps13', name: 'Copiadora Estrela Rio Grande', cnpj: '33.444.555/0001-13', type: 'copiadora', units: 1, city: 'Rio Grande da Serra', neighborhood: 'Centro', address: 'Rua Teste, 9', googleRating: 3.9, googleReviews: 14, origin: 'google_maps', ownerId: 'r6', status: 'descartada', contact: ['Dono ou gerente — a identificar', 'Dono'], phone: '(11) 99000-0113', createdDaysAgo: 15 }),
  shop({ id: 'ps14', name: 'Gráfica Santa Paula Offset', cnpj: '44.555.666/0001-14', type: 'offset_digital', units: 1, city: 'São Caetano do Sul', neighborhood: 'Santa Paula', address: 'Av. Modelo, 1.500', googleRating: 4.7, googleReviews: 120, origin: 'google_maps', ownerId: 'r2', status: 'prospect', contact: ['Dono ou gerente — a identificar', 'Dono'], phone: '(11) 99000-0114', createdDaysAgo: 9 }),
  shop({ id: 'ps15', name: 'Arte Final Comunicação Visual', cnpj: '55.666.777/0001-15', type: 'comunicacao_visual', units: 1, city: 'São Bernardo do Campo', neighborhood: 'Centro', address: 'Rua Amostra, 66', googleRating: 4.5, googleReviews: 87, origin: 'google_maps', ownerId: 'r2', status: 'em_negociacao', contact: ['Simone Araújo', 'Gerente da unidade'], phone: '(11) 99000-0115', createdDaysAgo: 5 }),
  shop({ id: 'ps16', name: 'Gráfica Utinga Print', cnpj: '66.777.888/0001-16', type: 'grafica_rapida', units: 1, city: 'Santo André', neighborhood: 'Utinga', address: 'Rua Demonstrativa, 310', googleRating: 4.3, googleReviews: 41, origin: 'google_maps', ownerId: 'r6', status: 'prospect', contact: ['Dono ou gerente — a identificar', 'Dono'], phone: '(11) 99000-0116', createdDaysAgo: 8 }),
  shop({ id: 'ps17', name: 'Diadema Digital Impressos', cnpj: '77.888.999/0001-17', type: 'offset_digital', units: 1, city: 'Diadema', neighborhood: 'Piraporinha', address: 'Av. Protótipo, 820', googleRating: 4.4, googleReviews: 66, origin: 'google_maps', ownerId: 'r2', status: 'em_negociacao', contact: ['Carlos Eduardo Pinto', 'Dono'], phone: '(11) 99000-0117', createdDaysAgo: 4 }),
  shop({ id: 'ps18', name: 'Gráfica Jardim do Mar', cnpj: '88.999.000/0001-18', type: 'grafica_rapida', units: 1, city: 'São Bernardo do Campo', neighborhood: 'Jardim do Mar', address: 'Rua Simulação, 25', googleRating: 4.8, googleReviews: 59, origin: 'google_maps', ownerId: 'r6', status: 'prospect', contact: ['Dono ou gerente — a identificar', 'Dono'], phone: '(11) 99000-0118', createdDaysAgo: 2 }),
  shop({ id: 'ps19', name: 'Copiadora Vila Alpina', cnpj: '99.000.111/0001-19', type: 'copiadora', units: 1, city: 'São Paulo', neighborhood: 'Vila Alpina', address: 'Rua Hipótese, 140', googleRating: 4.0, googleReviews: 22, origin: 'porta_a_porta', ownerId: 'r2', status: 'descartada', contact: ['Sr. Nelson Batista', 'Dono'], phone: '(11) 99000-0119', createdDaysAgo: 45 }),
  shop({ id: 'ps20', name: 'Gráfica Paulicéia Express', cnpj: '10.111.222/0001-20', type: 'grafica_rapida', units: 1, city: 'São Bernardo do Campo', neighborhood: 'Paulicéia', address: 'Rua Ilustração, 58', googleRating: 4.2, googleReviews: 38, origin: 'google_maps', ownerId: 'r2', status: 'prospect', contact: ['Dono ou gerente — a identificar', 'Dono'], phone: '(11) 99000-0120', createdDaysAgo: 12 }),
]

const painsByType: Record<PrintShopType, string[]> = {
  grafica_rapida: [
    'Pedidos chegam pelo WhatsApp e balcão e ficam anotados no caderno',
    'Clientes esquecem de retirar — material parado no balcão',
    'Cobrança manual por Pix, sem controle de quem já pagou',
  ],
  offset_digital: [
    'Prazos de produção e entrega controlados em planilha',
    'Clientes empresa pagam no fim do mês e a inadimplência não é acompanhada',
    'Retrabalho por falta de confirmação de arte e data de entrega',
  ],
  comunicacao_visual: [
    'Agenda da equipe de instalação desorganizada (fachadas, adesivos, placas)',
    'Visitas técnicas remarcadas sem aviso ao cliente',
    'Sinal de 50% e saldo cobrados manualmente',
  ],
  copiadora: [
    'Muito movimento de balcão e encomendas sem registro',
    'Clientes fiado / mensalistas sem controle de cobrança',
    'Dono acumula atendimento e financeiro',
  ],
  etiquetas_rotulos: [
    'Pedidos recorrentes de clientes industriais sem agenda de reposição',
    'Faturamento mensal por boleto feito à mão',
    'Pouca visibilidade de quais pedidos atrasam',
  ],
}

function dossier(id: string, ps: PrintShop, plan: Plan['id'], icp: number, stage: ProspectDossier['stage'], daysAgo: number, value: number): ProspectDossier {
  const planName = PLANS.find((p) => p.id === plan)!.name
  const rating = ps.googleRating ? `nota ${ps.googleRating.toLocaleString('pt-BR')} no Google (${ps.googleReviews} avaliações)` : 'sem nota no Google'
  return {
    id,
    printShopId: ps.id,
    suggestedPlanId: plan,
    icpScore: icp,
    stage,
    profile: `${ps.name} é uma ${typeLower(ps.type)} em ${ps.neighborhood}, ${ps.city}/SP, com ${ps.units > 1 ? `${ps.units} unidades` : '1 unidade'} e ${rating}. Atende balcão e clientes empresa da região.`,
    pains: painsByType[ps.type],
    pitch:
      plan === 'rede'
        ? `Plano Rede: uma agenda e uma cobrança para as ${ps.units} unidades, com painel consolidado para o dono e visão por gerente.`
        : plan === 'profissional'
          ? `Plano Profissional: agenda de produção, entregas e instalações + cobrança recorrente dos clientes PJ, com lembretes automáticos e controle de inadimplência.`
          : `Plano ${planName}: tirar pedidos e retiradas do caderno/WhatsApp, avisar o cliente automaticamente e receber por Pix ou boleto sem planilha.`,
    decisionMaker: ps.mainContact,
    estimatedMonthlyValue: value,
    createdAt: rel(-daysAgo),
  }
}
function typeLower(t: PrintShopType) {
  return {
    grafica_rapida: 'gráfica rápida',
    offset_digital: 'gráfica offset/digital',
    comunicacao_visual: 'empresa de comunicação visual',
    copiadora: 'copiadora',
    etiquetas_rotulos: 'gráfica de etiquetas e rótulos',
  }[t]
}

const byId = (id: string) => printShops.find((p) => p.id === id)!

const dossiers: ProspectDossier[] = [
  dossier('d1', byId('ps11'), 'basico', 72, 'dossier_ready', 10, 249),
  dossier('d2', byId('ps14'), 'profissional', 88, 'dossier_ready', 9, 399),
  dossier('d3', byId('ps16'), 'basico', 70, 'dossier_ready', 8, 249),
  dossier('d4', byId('ps20'), 'basico', 66, 'dossier_ready', 12, 249),
  dossier('d5', byId('ps18'), 'basico', 74, 'dossier_ready', 2, 249),
  dossier('d6', byId('ps5'), 'basico', 69, 'contacting', 6, 249),
  dossier('d7', byId('ps15'), 'profissional', 84, 'contacting', 5, 399),
  dossier('d8', byId('ps17'), 'profissional', 81, 'visit_scheduled', 4, 399),
  dossier('d9', byId('ps3'), 'profissional', 86, 'visit_scheduled', 21, 399),
  dossier('d10', byId('ps2'), 'profissional', 79, 'visit_scheduled', 30, 399),
  dossier('d11', byId('ps10'), 'rede', 94, 'visit_scheduled', 25, 1396),
  dossier('d12', byId('ps13'), 'basico', 35, 'discarded', 15, 249),
]
dossiers[11].pains = ['Movimento muito baixo', 'Dono informou que está fechando a loja', 'Sem clientes empresa']

const h = (id: string, days: number, text: string, by?: string) => ({ id, at: rel(days, 10), text, by })

const opportunities: Opportunity[] = [
  { id: 'OPT-101', printShopId: 'ps2', planId: 'profissional', units: 1, monthlyValue: 399, probability: 70, ownerId: 'r3', expectedClose: rel(7), stage: 'proposal', dossierId: 'd10', proposalId: 'PRP-101', createdAt: rel(-28), history: [h('h1', -28, 'Primeiro contato por telefone (lead do Google Maps)', 'Renata Alves'), h('h2', -20, 'Visita com demonstração do Agenda Fit', 'Renata Alves'), h('h3', -6, 'Proposta Profissional enviada por e-mail', 'Renata Alves')] },
  { id: 'OPT-102', printShopId: 'ps3', planId: 'profissional', units: 1, monthlyValue: 399, probability: 50, ownerId: 'r2', expectedClose: rel(14), visitAt: rel(0, 15, 0), stage: 'visit', dossierId: 'd9', createdAt: rel(-20), history: [h('h4', -20, 'Contato com a gerente Juliana', 'Diego Martins'), h('h5', -3, 'Visita marcada para hoje 15h', 'Diego Martins')] },
  { id: 'OPT-103', printShopId: 'ps10', planId: 'rede', units: 4, monthlyValue: 1396, probability: 85, ownerId: 'r1', expectedClose: rel(5), stage: 'proposal', dossierId: 'd11', proposalId: 'PRP-103', createdAt: rel(-24), history: [h('h6', -24, 'Indicação da Offset Prudente', 'Patrícia Nogueira'), h('h7', -15, 'Visita à matriz em Santo André com o dono e 2 gerentes', 'Patrícia Nogueira'), h('h8', -2, 'Rascunho de proposta Rede (4 unidades, fidelidade 12 meses)', 'Patrícia Nogueira')] },
  { id: 'OPT-104', printShopId: 'ps4', planId: 'basico', units: 1, monthlyValue: 249, probability: 40, ownerId: 'r6', expectedClose: rel(20), stage: 'contact', createdAt: rel(-12), history: [h('h9', -12, 'Abordagem porta a porta', 'Lucas Ferraz'), h('h10', -1, 'Ligação de apresentação — pediu para retornar semana que vem', 'Lucas Ferraz')] },
  { id: 'OPT-106', printShopId: 'ps6', planId: 'profissional', units: 1, monthlyValue: 399, probability: 50, ownerId: 'r3', expectedClose: rel(18), visitAt: rel(1, 10, 0), stage: 'visit', createdAt: rel(-17), history: [h('h11', -17, 'Indicação de cliente (Gráfica Ponto Certo)', 'Renata Alves'), h('h12', -4, 'Visita agendada para amanhã 10h', 'Renata Alves')] },
  { id: 'OPT-108', printShopId: 'ps17', planId: 'profissional', units: 1, monthlyValue: 399, probability: 45, ownerId: 'r2', expectedClose: rel(21), visitAt: rel(0, 10, 30), stage: 'visit', dossierId: 'd8', createdAt: rel(-4), history: [h('h13', -4, 'Lead do Google Maps — contato com o dono', 'Diego Martins')] },
  { id: 'OPT-109', printShopId: 'ps15', planId: 'profissional', units: 1, monthlyValue: 399, probability: 30, ownerId: 'r2', expectedClose: rel(30), stage: 'contact', dossierId: 'd7', createdAt: rel(-5), history: [h('h14', -5, 'Primeira ligação — gerente pediu material por WhatsApp', 'Diego Martins')] },
  { id: 'OPT-110', printShopId: 'ps5', planId: 'basico', units: 1, monthlyValue: 249, probability: 25, ownerId: 'r2', expectedClose: rel(30), stage: 'contact', dossierId: 'd6', createdAt: rel(-6), history: [h('h15', -6, 'Ligação sem retorno — tentar de novo', 'Diego Martins')] },
  { id: 'OPT-099', printShopId: 'ps8', planId: 'basico', units: 1, monthlyValue: 249, probability: 100, ownerId: 'r3', expectedClose: rel(-5), stage: 'won', createdAt: rel(-38), history: [h('h16', -38, 'Lead do Google Maps', 'Renata Alves'), h('h17', -5, 'Fechado — assinatura Básico ativada', 'Renata Alves')] },
  { id: 'OPT-098', printShopId: 'ps19', planId: 'basico', units: 1, monthlyValue: 249, probability: 0, ownerId: 'r2', expectedClose: rel(-10), stage: 'lost', lostReason: 'Já usa planilha', createdAt: rel(-44), history: [h('h18', -44, 'Abordagem porta a porta', 'Diego Martins'), h('h19', -10, 'Perdido — dono prefere continuar na planilha', 'Diego Martins')] },
]

const STANDARD_SCOPE = [
  'Agenda Fit: agenda de pedidos, retiradas e entregas',
  'Cobrança por Pix e boleto com lembretes automáticos',
  'Implantação remota e treinamento da equipe (2 sessões)',
  'Suporte por WhatsApp em horário comercial',
]

const proposals: Proposal[] = [
  { id: 'PRP-101', opportunityId: 'OPT-101', planId: 'profissional', units: 1, scope: [...STANDARD_SCOPE, 'Cobrança recorrente de clientes PJ e controle de inadimplência'], monthlyValue: 399, paymentTerms: 'Mensal, boleto ou Pix, vencimento dia 10 · fidelidade de 12 meses', validityDays: 15, status: 'sent', createdAt: rel(-6) },
  { id: 'PRP-103', opportunityId: 'OPT-103', planId: 'rede', units: 4, scope: [...STANDARD_SCOPE, 'Painel consolidado multiunidade', 'Implantação presencial nas 4 unidades'], monthlyValue: 1396, paymentTerms: 'Mensal, boleto, vencimento dia 5 · fidelidade de 12 meses', validityDays: 15, status: 'draft', createdAt: rel(-2) },
]

const subscriptions: Subscription[] = [
  { id: 'ASS-2026-031', printShopId: 'ps1', planId: 'profissional', units: 1, monthlyValue: 399, startDate: rel(-340), commitmentEndDate: rel(25), status: 'active' },
  { id: 'ASS-2026-038', printShopId: 'ps12', planId: 'basico', units: 1, monthlyValue: 249, startDate: rel(-150), commitmentEndDate: rel(215), status: 'active' },
  { id: 'ASS-2026-024', printShopId: 'ps9', planId: 'profissional', units: 1, monthlyValue: 399, startDate: rel(-353), commitmentEndDate: rel(12), status: 'renewing' },
  { id: 'ASS-2026-040', printShopId: 'ps7', planId: 'profissional', units: 1, monthlyValue: 399, startDate: rel(-190), commitmentEndDate: rel(175), status: 'ticket_open' },
  { id: 'ASS-2026-042', printShopId: 'ps8', planId: 'basico', units: 1, monthlyValue: 249, startDate: rel(-5), commitmentEndDate: rel(360), status: 'onboarding' },
]

const tickets: Ticket[] = [
  { id: 'CH-301', subscriptionId: 'ASS-2026-040', printShopId: 'ps7', title: 'Lembrete de retirada não enviado', priority: 'high', openedAt: hoursAgo(52), ownerId: 'r5', status: 'open' },
  { id: 'CH-302', subscriptionId: 'ASS-2026-024', printShopId: 'ps9', title: 'Dúvida na emissão de cobrança', priority: 'medium', openedAt: hoursAgo(20), ownerId: 'r5', status: 'in_progress' },
  { id: 'CH-303', subscriptionId: 'ASS-2026-042', printShopId: 'ps8', title: 'Treinamento de nova atendente', priority: 'low', openedAt: hoursAgo(6), ownerId: 'r4', status: 'open' },
  { id: 'CH-298', subscriptionId: 'ASS-2026-031', printShopId: 'ps1', title: 'Ajuste no modelo de boleto', priority: 'low', openedAt: hoursAgo(240), ownerId: 'r5', status: 'resolved' },
]

const activities: Activity[] = [
  { id: 'a1', title: 'Visita — demonstração do Agenda Fit', type: 'visita', printShopId: 'ps17', ownerId: 'r2', dueAt: rel(0, 10, 30), priority: 'high', done: false },
  { id: 'a2', title: 'Visita — demonstração do Agenda Fit', type: 'visita', printShopId: 'ps3', ownerId: 'r2', dueAt: rel(0, 15, 0), priority: 'high', done: false },
  { id: 'a3', title: 'Follow-up da proposta Profissional', type: 'follow_up', printShopId: 'ps2', ownerId: 'r3', dueAt: rel(0, 17, 0), priority: 'medium', done: false },
  { id: 'a4', title: 'Visita — demonstração do Agenda Fit', type: 'visita', printShopId: 'ps6', ownerId: 'r3', dueAt: rel(1, 10, 0), priority: 'high', done: false },
  { id: 'a5', title: 'Revisar proposta Rede (4 unidades)', type: 'tarefa', printShopId: 'ps10', ownerId: 'r1', dueAt: rel(1, 14, 0), priority: 'high', done: false },
  { id: 'a6', title: 'Primeira ligação — lead do Google Maps', type: 'ligacao', printShopId: 'ps11', ownerId: 'r2', dueAt: rel(2, 9, 30), priority: 'medium', done: false },
  { id: 'a7', title: 'Conversar sobre renovação da fidelidade', type: 'ligacao', printShopId: 'ps1', ownerId: 'r3', dueAt: rel(3, 11, 0), priority: 'medium', done: false },
  { id: 'a8', title: 'Ligação de apresentação', type: 'ligacao', printShopId: 'ps4', ownerId: 'r6', dueAt: rel(-1, 16, 0), priority: 'low', done: true },
  { id: 'a9', title: 'Primeira ligação — lead do Google Maps', type: 'ligacao', printShopId: 'ps16', ownerId: 'r6', dueAt: rel(2, 14, 0), priority: 'low', done: false },
]

const tenants: Tenant[] = [
  { id: 't1', name: 'Grande ABC & São Paulo', segment: 'Gráficas', location: 'São Caetano do Sul/SP', salesRepsCount: 6 },
  { id: 't2', name: 'São Paulo — Zona Leste', segment: 'Gráficas', location: 'São Paulo/SP', salesRepsCount: 2 },
]

export function createSeed(): SeedData {
  return structuredClone({
    tenants,
    reps,
    plans: PLANS,
    icps: ICPS,
    printShops,
    dossiers,
    opportunities,
    proposals,
    subscriptions,
    tickets,
    activities,
  })
}
