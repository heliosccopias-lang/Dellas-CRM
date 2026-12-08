import { useNavigate } from 'react-router-dom'
import { AlertTriangle, Building2, CalendarCheck, ChevronRight, Clock, FileText, Headset, MapPinned, Sparkles, Trophy } from 'lucide-react'
import { PageHeader } from '../../components/layout'
import { Badge, Button, Card, CardHeader, KpiCard, KpiRow } from '../../components/ui'
import { cn, formatBRL, formatRelative } from '../../lib/utils'
import { useStore } from '../../store'
import { consolidatedFunnel, dashboardKpis, operationAlerts, shopById } from '../../store/selectors'
import { useUi } from '../../store/ui'

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'
}

export function DashboardPage() {
  const s = useStore()
  const navigate = useNavigate()
  const open = useUi((x) => x.open)
  const user = s.reps.find((r) => r.id === s.currentUserId)
  const tenant = s.tenants.find((t) => t.id === s.tenantId)
  const k = dashboardKpis(s)
  const funnel = consolidatedFunnel(s)
  const alerts = operationAlerts(s)
  const maxCount = Math.max(1, ...funnel.map((f) => f.count))
  const upcoming = s.activities
    .filter((a) => !a.done)
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt))
    .slice(0, 5)

  const alertCards = [
    alerts.lateTickets.length || alerts.openTickets.length
      ? {
          icon: Headset,
          tone: alerts.lateTickets.length ? 'danger' : 'warning',
          title: alerts.lateTickets.length ? `${alerts.lateTickets.length} chamado(s) aberto(s) há mais de 48 h` : `${alerts.openTickets.length} chamado(s) em aberto`,
          text: alerts.lateTickets
            .map((t) => shopById(s, t.printShopId)?.name)
            .concat(alerts.lateTickets.length ? [] : alerts.openTickets.map((t) => shopById(s, t.printShopId)?.name))
            .filter(Boolean)
            .join(', ') + ' — risco de cancelamento da assinatura.',
          action: 'Ver Pós-Venda',
          to: '/chamados',
        }
      : null,
    {
      icon: MapPinned,
      tone: alerts.staleLeads.length ? 'warning' : 'brand',
      title: `${alerts.staleLeads.length} gráfica(s) do Google Maps sem primeiro contato há 7 dias`,
      text: alerts.staleLeads.length
        ? `${alerts.staleLeads
            .slice(0, 3)
            .map((d) => shopById(s, d.printShopId)?.name)
            .join(', ')}${alerts.staleLeads.length > 3 ? '…' : ''} — lead frio converte menos.`
        : 'Todos os dossiês recentes já tiveram contato.',
      action: 'Abrir Prospecção',
      to: '/prospeccao',
    },
    {
      icon: FileText,
      tone: alerts.staleProposals.length ? 'danger' : 'brand',
      title: alerts.staleProposals.length
        ? `${alerts.staleProposals.length} proposta(s) parada(s) há mais de 10 dias`
        : `${alerts.proposalsNoMove.length} proposta(s) em aberto`,
      text: alerts.proposalsNoMove
        .map((o) => `${shopById(s, o.printShopId)?.name} (${formatBRL(o.monthlyValue)}/mês)`)
        .join(', ') || 'Nenhuma proposta aguardando resposta.',
      action: 'Ver Funil CRM',
      to: '/crm',
    },
  ].filter(Boolean) as Array<{ icon: typeof Headset; tone: string; title: string; text: string; action: string; to: string }>

  return (
    <>
      <PageHeader
        badge={tenant ? `Unidade · ${tenant.name}` : 'Painel'}
        aux={tenant?.location}
        title={`${greeting()}, ${user?.name.split(' ')[0] ?? ''}`}
        subtitle="Resumo da prospecção de gráficas, do funil de visitas e das assinaturas do Agenda Fit."
        actions={
          <Button onClick={() => open({ kind: 'new-prospect' })}>
            <Sparkles size={16} aria-hidden /> Nova Prospecção com IA
          </Button>
        }
      />

      <KpiRow cols={5}>
        <KpiCard label="Gráficas na carteira" icon={<Building2 size={17} />} value={k.activeShops} caption={`+${k.newThisWeek} nesta semana`} />
        <KpiCard label="Visitas marcadas" icon={<CalendarCheck size={17} />} value={k.visits} caption={`${k.visitsToday} hoje`} />
        <KpiCard
          label="Propostas em aberto"
          icon={<FileText size={17} />}
          value={k.proposalsCount}
          caption={`${formatBRL(k.proposalsMrr)}/mês em pipeline`}
        />
        <KpiCard
          label="Fechamentos no mês"
          icon={<Trophy size={17} />}
          tone="dark"
          prefix="R$"
          value={k.wonMrr.toLocaleString('pt-BR')}
          unit="/mês"
          caption={`${k.wonCount} fechamento(s) · MRR novo`}
        />
        <KpiCard
          label="Fidelidade a vencer"
          icon={<Clock size={17} />}
          tone="warning"
          highlight={k.expiring.length > 0}
          value={k.expiring.length}
          unit="em 30 dias"
          caption={k.expiring.map((x) => shopById(s, x.printShopId)?.name).join(' / ') || 'Nenhuma nos próximos 30 dias'}
        />
      </KpiRow>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_380px]">
        <div className="flex min-w-0 flex-col gap-5">
          <Card className="p-6">
            <CardHeader
              title="Funil consolidado · Ciclo comercial de gráficas"
              subtitle="Do dossiê de prospecção ao fechamento, em valor mensal recorrente."
              action={
                <button type="button" onClick={() => navigate('/crm')} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-ink hover:underline">
                  Ver funil completo <ChevronRight size={15} aria-hidden />
                </button>
              }
            />
            <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-5">
              {funnel.map((f, i) => (
                <Card inner key={f.id} className="flex flex-col gap-3 p-4">
                  <div className="flex min-h-8 items-start gap-2">
                    <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: f.color }} aria-hidden />
                    <span className="text-xs leading-snug font-semibold text-muted">
                      {i + 1}. {f.label}
                    </span>
                  </div>
                  <p className="text-[30px] leading-none font-semibold tracking-[-0.02em] text-ink">{f.count}</p>
                  <div className="hatch-soft h-2 overflow-hidden rounded-full bg-white">
                    <div className="h-full rounded-full" style={{ width: `${(f.count / maxCount) * 100}%`, background: f.color }} />
                  </div>
                  <p className="text-xs font-semibold text-money">{formatBRL(f.value)}/mês</p>
                </Card>
              ))}
            </div>
          </Card>

          <Card className="p-6">
            <CardHeader title="Alertas da operação" subtitle="O que precisa de atenção hoje." />
            <div className="mt-4 flex flex-col gap-3">
              {alertCards.map((a) => (
                <Card inner key={a.title} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                  <span
                    className={cn(
                      'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
                      a.tone === 'danger' ? 'bg-danger-50 text-danger' : a.tone === 'warning' ? 'bg-warning-50 text-[#8a5a00]' : 'bg-brand-100 text-brand-ink',
                    )}
                  >
                    {a.tone === 'brand' ? <a.icon size={18} aria-hidden /> : <AlertTriangle size={18} aria-hidden />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink">{a.title}</p>
                    <p className="mt-0.5 text-xs text-muted">{a.text}</p>
                  </div>
                  <Button size="sm" variant="secondary" onClick={() => navigate(a.to)}>
                    {a.action}
                  </Button>
                </Card>
              ))}
            </div>
          </Card>
        </div>

        <Card className="flex flex-col p-6">
          <CardHeader
            title="Atividades comerciais"
            subtitle="Próximas ligações, visitas e follow-ups."
            action={
              <button type="button" onClick={() => navigate('/atividades')} className="text-sm font-semibold text-brand-ink hover:underline">
                Ver todas
              </button>
            }
          />
          <ul className="mt-4 flex flex-col gap-2.5">
            {upcoming.map((a) => {
              const shop = shopById(s, a.printShopId)
              return (
                <li key={a.id}>
                  <button
                    type="button"
                    onClick={() => shop && open({ kind: 'print-shop', id: shop.id })}
                    className="flex w-full flex-col gap-1.5 rounded-[18px] border border-line bg-white p-3.5 text-left transition hover:-translate-y-px hover:border-brand-300"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-ink">{a.title}</p>
                      <Badge tone={a.priority === 'high' ? 'danger' : a.priority === 'medium' ? 'warning' : 'muted'} caps className="!px-2 !py-0.5 !text-[9.5px]">
                        {a.priority === 'high' ? 'Alta' : a.priority === 'medium' ? 'Média' : 'Baixa'}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted">
                      {shop?.name} · {shop?.city}
                    </p>
                    <p className="text-xs font-semibold text-money">{formatRelative(a.dueAt)}</p>
                  </button>
                </li>
              )
            })}
          </ul>
          <div className="mt-auto pt-5">
            <div className="rounded-[18px] bg-dark-950 p-4 text-white">
              <p className="text-[10.5px] font-bold tracking-[0.1em] text-brand-300 uppercase">Dica de rota</p>
              <p className="mt-1.5 text-sm leading-snug">Visitas presenciais no ABC convertem mais — agrupe as visitas por cidade no mesmo dia.</p>
            </div>
          </div>
        </Card>
      </div>
    </>
  )
}
