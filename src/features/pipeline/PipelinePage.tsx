import { useMemo, useState } from 'react'
import { Columns3, Gauge, List, Percent, Plus, Target, Wallet } from 'lucide-react'
import { PageHeader } from '../../components/layout'
import { KanbanBoard, useMoveOpportunity } from '../../components/crm'
import { Avatar, Badge, Button, Card, FilterBar, KpiCard, KpiRow, SearchInput, Table, Tabs, type Column } from '../../components/ui'
import { planLabel, proposalStatusLabel, stageColor, stageLabel } from '../../lib/labels'
import { formatBRL, formatDate } from '../../lib/utils'
import { useStore } from '../../store'
import { pipelineKpis } from '../../store/selectors'
import { useUi } from '../../store/ui'
import type { Opportunity } from '../../types'

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

export function PipelinePage({ proposalsOnly = false }: { proposalsOnly?: boolean }) {
  const s = useStore()
  const open = useUi((x) => x.open)
  const [view, setView] = useState<'kanban' | 'lista'>(proposalsOnly ? 'lista' : 'kanban')
  const [q, setQ] = useState('')
  const { move, dialog } = useMoveOpportunity()

  const base = useMemo(
    () => (proposalsOnly ? s.opportunities.filter((o) => o.proposalId || s.proposals.some((p) => p.opportunityId === o.id)) : s.opportunities),
    [s.opportunities, s.proposals, proposalsOnly],
  )
  const filtered = useMemo(() => {
    const n = norm(q.trim())
    if (!n) return base
    return base.filter((o) => {
      const shop = s.printShops.find((p) => p.id === o.printShopId)
      const rep = s.reps.find((r) => r.id === o.ownerId)
      return norm(`${o.id} ${shop?.name} ${shop?.city} ${planLabel[o.planId]} ${rep?.name}`).includes(n)
    })
  }, [base, q, s.printShops, s.reps])
  const k = pipelineKpis(s, base)

  const columns: Column<Opportunity>[] = [
    { key: 'id', header: 'Código', render: (o) => <span className="text-xs font-bold text-muted">{o.id}</span> },
    {
      key: 'shop',
      header: 'Gráfica',
      render: (o) => {
        const shop = s.printShops.find((p) => p.id === o.printShopId)
        return (
          <div>
            <p className="font-semibold text-ink">{shop?.name}</p>
            <p className="text-xs text-muted">
              {shop?.neighborhood} · {shop?.city}
            </p>
          </div>
        )
      },
    },
    { key: 'plan', header: 'Plano', render: (o) => <Badge tone="soft">{planLabel[o.planId] + (o.units > 1 ? ` · ${o.units}un` : '')}</Badge> },
    {
      key: 'value',
      header: 'Valor',
      render: (o) => (
        <span className="font-bold text-money">
          {formatBRL(o.monthlyValue)}
          <span className="text-xs font-light text-muted">/mês</span>
        </span>
      ),
    },
    { key: 'prob', header: '% Prob.', render: (o) => <span className="font-semibold">{o.probability}%</span> },
    {
      key: 'stage',
      header: 'Etapa',
      render: (o) => (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-2.5 py-1 text-xs font-semibold text-ink">
          <span className="h-2 w-2 rounded-full" style={{ background: stageColor[o.stage] }} aria-hidden />
          {stageLabel[o.stage]}
        </span>
      ),
    },
    ...(proposalsOnly
      ? [
          {
            key: 'proposal',
            header: 'Proposta',
            render: (o: Opportunity) => {
              const p = s.proposals.find((x) => x.opportunityId === o.id)
              return p ? <Badge tone={p.status === 'draft' ? 'hatch' : 'outline'}>{proposalStatusLabel[p.status]}</Badge> : '—'
            },
          },
        ]
      : []),
    {
      key: 'owner',
      header: 'Responsável',
      render: (o) => {
        const rep = s.reps.find((r) => r.id === o.ownerId)
        return rep ? (
          <span className="flex items-center gap-2">
            <Avatar name={rep.name} size={26} />
            <span className="text-xs font-semibold">{rep.name}</span>
          </span>
        ) : null
      },
    },
    { key: 'close', header: 'Previsão', render: (o) => <span className="text-xs">{formatDate(o.expectedClose)}</span> },
    {
      key: 'act',
      header: <span className="sr-only">Ações</span>,
      render: (o) => (
        <Button size="sm" variant="secondary" onClick={() => open({ kind: 'opportunity', id: o.id, tab: proposalsOnly ? 'proposta' : 'resumo' })}>
          {proposalsOnly ? 'Ver proposta' : 'Detalhes'}
        </Button>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        badge={proposalsOnly ? 'Propostas · Funil comercial' : 'Funil comercial · Gráficas'}
        title={proposalsOnly ? 'Propostas' : 'CRM de Vendas — Agenda Fit'}
        subtitle={
          proposalsOnly
            ? 'Oportunidades com proposta gerada: rascunhos, enviadas, em assinatura e assinadas.'
            : 'Arraste as oportunidades entre Contato, Visita, Proposta e Fechado. Ganhou? A assinatura nasce sozinha no Pós-Venda.'
        }
        actions={
          <>
            <Tabs
              label="Modo de visualização"
              value={view}
              onChange={setView}
              items={[
                { id: 'kanban', label: <span className="inline-flex items-center gap-1.5"><Columns3 size={15} aria-hidden /> Kanban</span> },
                { id: 'lista', label: <span className="inline-flex items-center gap-1.5"><List size={15} aria-hidden /> Visão Lista</span> },
              ]}
            />
            <Button onClick={() => open({ kind: 'new-opportunity' })}>
              <Plus size={16} aria-hidden /> Nova Oportunidade
            </Button>
          </>
        }
      />
      <KpiRow>
        <KpiCard label="Total de oportunidades" icon={<Target size={17} />} value={k.total} caption={`${k.open} em aberto`} />
        <KpiCard label="Valor potencial" icon={<Wallet size={17} />} prefix="R$" value={k.potentialMrr.toLocaleString('pt-BR')} unit="/mês" caption={`Ponderado: ${formatBRL(k.weightedMrr)}/mês`} />
        <KpiCard label="Taxa de conversão" icon={<Percent size={17} />} tone="dark" value={k.conversion} unit="%" caption="Ganhas ÷ fechadas" />
        <KpiCard label="Em proposta" icon={<Gauge size={17} />} value={k.inProposal} caption={`${formatBRL(k.inProposalMrr)}/mês aguardando resposta`} />
      </KpiRow>
      <Card className="flex flex-col gap-4 p-4 sm:p-5">
        <FilterBar info={`Exibindo ${filtered.length} de ${base.length} registros`}>
          <SearchInput value={q} onChange={setQ} placeholder="Buscar por código (OPT-…), gráfica, plano ou vendedor…" />
        </FilterBar>
        {view === 'kanban' ? (
          <KanbanBoard opportunities={filtered} shops={s.printShops} reps={s.reps} onMove={move} onOpen={(id) => open({ kind: 'opportunity', id })} />
        ) : (
          <Table columns={columns} rows={filtered} rowKey={(o) => o.id} caption="Oportunidades" />
        )}
      </Card>
      {dialog}
    </>
  )
}
