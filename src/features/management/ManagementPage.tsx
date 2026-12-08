import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertOctagon, BrainCircuit, Clock, Filter, Gauge, Handshake, Sparkles, Users, Wallet } from 'lucide-react'
import { PageHeader } from '../../components/layout'
import { Avatar, Badge, Button, Card, CardHeader, Chip, FilterSelect, HatchBar, KpiCard, KpiRow, toast } from '../../components/ui'
import { CITIES, options, planLabel } from '../../lib/labels'
import { cn, formatBRL } from '../../lib/utils'
import { provider } from '../../services/ai'
import { useStore, type AppState } from '../../store'
import { avgDaysToVisit, managementFunnel, operationAlerts, repLoad, repPerformance } from '../../store/selectors'
import type { SalesRep } from '../../types'

const PERIODS = [
  { value: '30', label: 'Últimos 30 dias' },
  { value: '90', label: 'Últimos 90 dias' },
  { value: '365', label: 'Últimos 12 meses' },
]
const SLA_DAYS = 7

type Seal = 'Fora da curva' | 'Desempenho consistente' | 'Carga crítica' | 'Baixa conversão'

export function ManagementPage() {
  const s = useStore()
  const navigate = useNavigate()
  const [period, setPeriod] = useState('90')
  const [repFilter, setRepFilter] = useState<string[]>([])
  const [plan, setPlan] = useState('')
  const [city, setCity] = useState('')
  const [diagnosis, setDiagnosis] = useState<Record<string, string>>({})
  const [loadingDiag, setLoadingDiag] = useState<string | null>(null)

  /** Recorte do estado conforme os filtros: todos os cálculos abaixo usam este recorte. */
  const scoped: AppState = useMemo(() => {
    const since = Date.now() - Number(period) * 86400000
    const shopOk = (id: string) => {
      const p = s.printShops.find((x) => x.id === id)
      return !!p && (!city || p.city === city) && (!repFilter.length || repFilter.includes(p.ownerId))
    }
    const opportunities = s.opportunities.filter(
      (o) => new Date(o.createdAt).getTime() >= since && (!plan || o.planId === plan) && (!repFilter.length || repFilter.includes(o.ownerId)) && shopOk(o.printShopId),
    )
    return {
      ...s,
      opportunities,
      dossiers: s.dossiers.filter((d) => new Date(d.createdAt).getTime() >= since && (!plan || d.suggestedPlanId === plan) && shopOk(d.printShopId)),
      subscriptions: s.subscriptions.filter((x) => (!plan || x.planId === plan) && shopOk(x.printShopId)),
    }
  }, [s, period, plan, city, repFilter])

  const sales = s.reps.filter((r) => r.team === 'comercial' && (!repFilter.length || repFilter.includes(r.id)))
  const reached = scoped.opportunities.filter((o) => o.stage !== 'contact' && (o.stage !== 'lost' || o.visitAt)).length
  const contactToVisit = scoped.opportunities.length ? Math.round((reached / scoped.opportunities.length) * 100) : 0
  const won = scoped.opportunities.filter((o) => o.stage === 'won').length
  const funnelToClose = scoped.opportunities.length ? Math.round((won / scoped.opportunities.length) * 100) : 0
  const avgVisit = avgDaysToVisit(scoped)
  const mrr = scoped.subscriptions.reduce((t, x) => t + x.monthlyValue, 0)
  const funnel = managementFunnel(scoped)
  const perf = sales.map((r) => ({ rep: r, load: repLoad(scoped, r), perf: repPerformance(scoped, r) }))
  const avgConv = perf.length ? Math.round(perf.reduce((t, x) => t + x.perf.conversion, 0) / perf.length) : 0
  const seal = (x: (typeof perf)[number]): Seal =>
    x.load.pct > 100 ? 'Carga crítica' : x.perf.conversion >= avgConv + 8 ? 'Fora da curva' : x.perf.conversion <= avgConv - 8 ? 'Baixa conversão' : 'Desempenho consistente'
  const alerts = operationAlerts(scoped)

  const reassign = (from: SalesRep) => {
    const target = [...perf].filter((x) => x.rep.id !== from.id).sort((a, b) => a.load.pct - b.load.pct)[0]?.rep
    if (!target) return
    const withOpp = new Set(s.opportunities.map((o) => o.dossierId))
    const movable = s.dossiers.filter((d) => {
      const p = s.printShops.find((x) => x.id === d.printShopId)
      return p?.ownerId === from.id && d.stage === 'dossier_ready' && !withOpp.has(d.id)
    })
    const n = Math.max(1, Math.ceil(movable.length / 2))
    movable.slice(0, n).forEach((d) => {
      const p = s.printShops.find((x) => x.id === d.printShopId)!
      s.upsertPrintShop({ ...p, ownerId: target.id })
    })
    toast(`${Math.min(n, movable.length)} lead(s) reatribuído(s)`, `De ${from.name} para ${target.name}`)
  }

  const runDiagnosis = async (x: (typeof perf)[number]) => {
    setLoadingDiag(x.rep.id)
    const text = await provider.diagnoseRep({ name: x.rep.name, conversion: x.perf.conversion, loadPct: x.load.pct, lostReasons: x.perf.lostReasons })
    setDiagnosis((d) => ({ ...d, [x.rep.id]: text }))
    setLoadingDiag(null)
  }

  const bottlenecks = [
    {
      area: 'Prospecção',
      active: alerts.staleLeads.length > 0,
      text: alerts.staleLeads.length ? `${alerts.staleLeads.length} lead(s) do Google Maps com dossiê pronto há 7+ dias sem primeiro contato.` : 'Leads do Google Maps sendo contatados em dia.',
      action: 'Abrir Prospecção',
      to: '/prospeccao',
    },
    {
      area: 'Vendas / CRM',
      active: avgVisit > SLA_DAYS || alerts.staleProposals.length > 0,
      text:
        avgVisit > SLA_DAYS
          ? `Tempo médio até a visita de ${avgVisit} dias (meta: ${SLA_DAYS}). Agrupe visitas por cidade.`
          : alerts.staleProposals.length
            ? `${alerts.staleProposals.length} proposta(s) sem movimento há 10+ dias.`
            : 'Visitas e propostas dentro da meta.',
      action: 'Ver Funil CRM',
      to: '/crm',
    },
    {
      area: 'Pós-venda',
      active: alerts.lateTickets.length > 0,
      text: alerts.lateTickets.length ? `${alerts.lateTickets.length} chamado(s) aberto(s) há mais de 48 h — risco de cancelamento.` : 'Chamados respondidos dentro de 48 h.',
      action: 'Ver Chamados',
      to: '/chamados',
    },
  ]
  const sealTone: Record<Seal, string> = {
    'Fora da curva': 'bg-dark-950 text-white',
    'Desempenho consistente': 'bg-brand-100 text-brand-ink',
    'Carga crítica': 'bg-danger text-white',
    'Baixa conversão': 'bg-warning-50 text-[#8a5a00]',
  }

  return (
    <>
      <PageHeader
        badge="Exclusivo gestor comercial"
        title="Painel de Gestão Comercial"
        subtitle="Carga da equipe, conversão por consultor e gargalos do ciclo: prospecção → visita → proposta → assinatura."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Filter size={16} className="text-muted" aria-hidden />
            <FilterSelect label="Período" value={period} onChange={(v) => setPeriod(v || '90')} options={PERIODS} />
            <FilterSelect label="Planos" value={plan} onChange={setPlan} options={options(planLabel)} />
            <FilterSelect label="Cidade" value={city} onChange={setCity} options={CITIES.map((c) => ({ value: c, label: c }))} />
          </div>
        }
      />
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtrar consultores">
        <span className="text-xs font-bold tracking-[0.08em] text-muted uppercase">Consultores</span>
        <Chip active={!repFilter.length} onClick={() => setRepFilter([])}>
          Todos
        </Chip>
        {s.reps
          .filter((r) => r.team === 'comercial')
          .map((r) => (
            <Chip key={r.id} active={repFilter.includes(r.id)} onClick={() => setRepFilter((f) => (f.includes(r.id) ? f.filter((x) => x !== r.id) : [...f, r.id]))}>
              {r.name}
            </Chip>
          ))}
      </div>

      <KpiRow>
        <KpiCard label="Contato → Visita" icon={<Handshake size={17} />} value={contactToVisit} unit="%" caption={`${reached} de ${scoped.opportunities.length} oportunidades chegaram à visita`} />
        <KpiCard label="Funil → Fechamento" icon={<Gauge size={17} />} value={funnelToClose} unit="%" caption={`${won} ganha(s) no período`} />
        <KpiCard
          label="Tempo médio até a visita"
          icon={<Clock size={17} />}
          tone={avgVisit > SLA_DAYS ? 'danger' : 'brand'}
          value={avgVisit}
          unit="dias"
          caption={`Meta de SLA: ${SLA_DAYS} dias`}
        />
        <KpiCard label="MRR total em carteira" icon={<Wallet size={17} />} tone="dark" prefix="R$" value={mrr.toLocaleString('pt-BR')} unit="/mês" caption={`${scoped.subscriptions.length} assinatura(s)`} />
      </KpiRow>

      <Card className="p-6">
        <CardHeader
          title="Carga de trabalho por consultor"
          subtitle="Oportunidades abertas + dossiês prontos sem contato, contra a capacidade de cada um."
          action={<Badge tone="danger">Destaque em vermelho = sobrecarregado</Badge>}
        />
        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          {perf.map((x) => {
            const over = x.load.pct > 100
            return (
              <Card inner key={x.rep.id} className={cn('flex flex-col gap-3 p-4', over && 'border border-danger/40 bg-danger-50/70')}>
                <div className="flex items-center gap-3">
                  <Avatar name={x.rep.name} size={40} />
                  <div className="min-w-0 leading-tight">
                    <p className="truncate font-semibold text-ink">{x.rep.name}</p>
                    <p className="truncate text-xs text-muted">{x.rep.role}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <p className="text-muted">Oportunidades</p>
                    <p className="text-lg font-semibold text-ink">{x.load.opportunities}</p>
                  </div>
                  <div>
                    <p className="text-muted">Pipeline</p>
                    <p className="text-lg font-semibold text-money">{formatBRL(x.load.pipelineMrr)}</p>
                  </div>
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-muted">
                      {x.load.items}/{x.rep.capacity} itens
                    </span>
                    <span className={cn('font-bold', over ? 'text-danger' : 'text-ink')}>{x.load.pct}%</span>
                  </div>
                  <HatchBar value={x.load.items} max={x.rep.capacity} label={`Capacidade de ${x.rep.name}`} />
                </div>
                {over && (
                  <button type="button" onClick={() => reassign(x.rep)} className="self-start text-xs font-bold text-danger hover:underline">
                    Reatribuir leads →
                  </button>
                )}
              </Card>
            )
          })}
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_1.2fr]">
        <Card className="p-6">
          <CardHeader title="Funil consolidado do ciclo comercial" subtitle="Quantidade e % em relação ao topo do funil." />
          <ol className="mt-5 flex flex-col gap-3">
            {funnel.map((f, i) => (
              <li key={f.label} className="flex items-center gap-3">
                <span className="w-6 text-right text-xs font-bold text-muted">{i + 1}</span>
                <div className="flex-1">
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="font-semibold text-ink">{f.label}</span>
                    <span className="text-muted">
                      <span className="font-bold text-ink">{f.count}</span> · {f.pct}%
                    </span>
                  </div>
                  <div className="hatch-soft h-3 overflow-hidden rounded-full bg-surface-muted">
                    <div className="h-full rounded-full" style={{ width: `${Math.max(f.pct, 3)}%`, background: `var(--stage-${Math.min(5, i + 1)})` }} />
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </Card>

        <Card className="p-6">
          <CardHeader title="Gargalos identificados no ciclo comercial" action={<Badge tone="dark">{bottlenecks.filter((b) => b.active).length} gargalo(s) ativo(s)</Badge>} />
          <div className="mt-4 flex flex-col gap-3">
            {bottlenecks.map((b) => (
              <Card inner key={b.area} className={cn('flex flex-col gap-3 p-4 sm:flex-row sm:items-center', b.active && 'border border-danger/30 bg-danger-50/60')}>
                <span className={cn('inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full', b.active ? 'bg-danger text-white' : 'bg-brand-100 text-brand-ink')}>
                  <AlertOctagon size={18} aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-ink">
                    {b.area} {b.active ? '· gargalo ativo' : '· ok'}
                  </p>
                  <p className="text-xs text-muted">{b.text}</p>
                </div>
                <Button size="sm" variant="secondary" onClick={() => navigate(b.to)}>
                  {b.action}
                </Button>
              </Card>
            ))}
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <CardHeader
          title="Comparativo de eficiência entre consultores"
          subtitle="Conversão, MRR fechado e motivos de perda — com diagnóstico de IA."
          action={<Badge tone="soft">Média da equipe: {avgConv}% de conversão</Badge>}
        />
        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          {perf.map((x) => {
            const sl = seal(x)
            const needsHelp = sl === 'Baixa conversão' || sl === 'Carga crítica'
            return (
              <Card inner key={x.rep.id} className="flex flex-col gap-3 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-2">
                    <Avatar name={x.rep.name} size={32} />
                    <span className="truncate text-sm font-semibold text-ink">{x.rep.name}</span>
                  </span>
                </div>
                <span className={cn('self-start rounded-full px-2.5 py-1 text-[11px] font-bold', sealTone[sl])}>{sl}</span>
                <dl className="grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <dt className="text-muted">Conversão</dt>
                    <dd className="text-base font-semibold text-ink">{x.perf.conversion}%</dd>
                  </div>
                  <div>
                    <dt className="text-muted">MRR fechado</dt>
                    <dd className="text-base font-semibold text-money">{formatBRL(x.perf.mrrClosed)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted">Perda</dt>
                    <dd className="text-base font-semibold text-ink">{x.perf.lossRate}%</dd>
                  </div>
                </dl>
                <p className="rounded-[14px] bg-white px-3 py-2 text-xs text-body">
                  <span className="font-semibold">Gargalo / motivo de perda: </span>
                  {x.perf.lostReasons[0] ?? (x.load.pct > 100 ? 'muitos leads sem primeiro contato' : '—')}
                </p>
                {needsHelp && (
                  <Button size="sm" variant="dark" onClick={() => toast('Apoio agendado', `Visita acompanhada com ${x.rep.name} (simulado).`)}>
                    Oferecer apoio na visita
                  </Button>
                )}
                <div className="mt-1 rounded-[14px] border border-line bg-white p-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.06em] text-muted uppercase">
                    <BrainCircuit size={13} aria-hidden /> Diagnóstico IA
                  </p>
                  {diagnosis[x.rep.id] ? (
                    <>
                      <p className="mt-1.5 text-xs text-body">{diagnosis[x.rep.id]}</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {['Agendar visita acompanhada', 'Enviar treinamento', 'Reatribuir leads', 'Alerta de SLA'].map((a) => (
                          <button
                            key={a}
                            type="button"
                            onClick={() => (a === 'Reatribuir leads' ? reassign(x.rep) : toast(a, `${x.rep.name} (simulado)`, 'info'))}
                            className="rounded-full border border-line px-2.5 py-1 text-[11px] font-semibold text-body hover:border-brand-300 hover:text-brand-ink"
                          >
                            {a}
                          </button>
                        ))}
                      </div>
                    </>
                  ) : (
                    <Button size="sm" variant="ghost" className="mt-1 px-2" disabled={loadingDiag === x.rep.id} onClick={() => runDiagnosis(x)}>
                      <Sparkles size={13} aria-hidden /> {loadingDiag === x.rep.id ? 'Analisando…' : 'Gerar diagnóstico'}
                    </Button>
                  )}
                </div>
              </Card>
            )
          })}
        </div>
      </Card>
      <p className="flex items-center gap-1.5 text-xs text-muted">
        <Users size={13} aria-hidden /> Implantação e suporte ({s.reps.filter((r) => r.team === 'pos_venda').map((r) => r.name).join(', ')}) não entram na carga comercial.
      </p>
    </>
  )
}
