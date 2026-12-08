import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarClock, CheckCircle2, Headset, Pencil, Plus, Repeat, Trash2, Wallet, Zap } from 'lucide-react'
import { PageHeader } from '../../components/layout'
import { Avatar, Badge, Button, Card, ConfirmDialog, EmptyState, FilterBar, FilterSelect, IconButton, KpiCard, KpiRow, SearchInput, Table, Tabs, toast, type Column } from '../../components/ui'
import { options, planLabel, printShopTypeLabel, priorityLabel, subscriptionStatusLabel, ticketStatusLabel } from '../../lib/labels'
import { cn, daysBetween, formatBRL, formatDate } from '../../lib/utils'
import { useStore } from '../../store'
import { postSalesKpis } from '../../store/selectors'
import { useUi } from '../../store/ui'
import type { Subscription, Ticket } from '../../types'
import { SubscriptionForm } from './SubscriptionForm'
import { TicketForm } from './TicketForm'

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
const subTone = { active: 'dark', onboarding: 'soft', renewing: 'warning', ticket_open: 'danger' } as const

export function PostSalesPage({ mode }: { mode: 'assinaturas' | 'chamados' }) {
  const s = useStore()
  const navigate = useNavigate()
  const open = useUi((x) => x.open)
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [editSub, setEditSub] = useState<Subscription | null>(null)
  const [editTicket, setEditTicket] = useState<Ticket | null>(null)
  const [del, setDel] = useState<{ kind: 'sub' | 'ticket'; id: string } | null>(null)
  const k = postSalesKpis(s)
  const shopName = (id: string) => s.printShops.find((p) => p.id === id)?.name ?? ''

  const subs = useMemo(() => {
    const n = norm(q.trim())
    return s.subscriptions
      .filter((x) => !status || x.status === status)
      .filter((x) => !n || norm(`${x.id} ${shopName(x.printShopId)} ${planLabel[x.planId]}`).includes(n))
      .sort((a, b) => a.commitmentEndDate.localeCompare(b.commitmentEndDate))
  }, [s.subscriptions, s.printShops, q, status])

  const tickets = useMemo(() => {
    const n = norm(q.trim())
    return s.tickets
      .filter((t) => !status || t.status === status)
      .filter((t) => !n || norm(`${t.id} ${t.title} ${shopName(t.printShopId)}`).includes(n))
      .sort((a, b) => (a.status === 'resolved' ? 1 : 0) - (b.status === 'resolved' ? 1 : 0) || a.openedAt.localeCompare(b.openedAt))
  }, [s.tickets, s.printShops, q, status])

  const subColumns: Column<Subscription>[] = [
    {
      key: 'shop',
      header: 'Gráfica',
      render: (x) => {
        const shop = s.printShops.find((p) => p.id === x.printShopId)
        return (
          <button type="button" className="text-left" onClick={() => shop && open({ kind: 'print-shop', id: shop.id })}>
            <p className="font-semibold text-ink hover:underline">{shop?.name}</p>
            <p className="text-xs text-muted">
              {x.id} · {shop ? printShopTypeLabel[shop.type] : ''}
            </p>
          </button>
        )
      },
    },
    { key: 'plan', header: 'Plano', render: (x) => <Badge tone="soft">{planLabel[x.planId] + (x.units > 1 ? ` · ${x.units} unidades` : '')}</Badge> },
    {
      key: 'value',
      header: 'Valor mensal',
      render: (x) => (
        <span className="font-bold text-money">
          {formatBRL(x.monthlyValue)}
          <span className="text-xs font-light text-muted">/mês</span>
        </span>
      ),
    },
    {
      key: 'renew',
      header: 'Fim da fidelidade',
      render: (x) => {
        const days = daysBetween(new Date(), x.commitmentEndDate)
        return (
          <div className="flex flex-col items-start gap-1">
            <span className="text-sm">{formatDate(x.commitmentEndDate)}</span>
            {days >= 0 && days <= 30 && <Badge tone="warning">Vence em {days} dias</Badge>}
          </div>
        )
      },
    },
    { key: 'status', header: 'Status', render: (x) => <Badge tone={subTone[x.status]}>{subscriptionStatusLabel[x.status]}</Badge> },
    {
      key: 'act',
      header: <span className="sr-only">Ações</span>,
      render: (x) => (
        <div className="flex items-center justify-end gap-1.5">
          <Button size="sm" variant="secondary" onClick={() => open({ kind: 'new-ticket', subscriptionId: x.id })}>
            <Plus size={13} aria-hidden /> Abrir Chamado
          </Button>
          <IconButton size="sm" label={`Editar ${x.id}`} onClick={() => setEditSub(x)}>
            <Pencil size={13} />
          </IconButton>
          <IconButton size="sm" label={`Excluir ${x.id}`} onClick={() => setDel({ kind: 'sub', id: x.id })}>
            <Trash2 size={13} />
          </IconButton>
        </div>
      ),
    },
  ]

  const ticketColumns: Column<Ticket>[] = [
    {
      key: 'title',
      header: 'Chamado',
      render: (t) => (
        <div>
          <p className="font-semibold text-ink">{t.title}</p>
          <p className="text-xs text-muted">{t.id}</p>
        </div>
      ),
    },
    {
      key: 'shop',
      header: 'Gráfica / assinatura',
      render: (t) => (
        <div>
          <p className="text-sm text-ink">{shopName(t.printShopId)}</p>
          <p className="text-xs text-muted">{t.subscriptionId}</p>
        </div>
      ),
    },
    { key: 'prio', header: 'Prioridade', render: (t) => <Badge tone={t.priority === 'high' ? 'danger' : t.priority === 'medium' ? 'warning' : 'muted'}>{priorityLabel[t.priority]}</Badge> },
    {
      key: 'hours',
      header: 'Em aberto',
      render: (t) => {
        if (t.status === 'resolved') return <span className="text-xs text-muted">—</span>
        const h = Math.round((Date.now() - new Date(t.openedAt).getTime()) / 3600000)
        return <span className={cn('rounded-full px-2.5 py-1 text-xs font-bold', h > 48 ? 'bg-danger text-white' : 'bg-surface-muted text-ink')}>{h} h</span>
      },
    },
    {
      key: 'owner',
      header: 'Responsável',
      render: (t) => {
        const r = s.reps.find((x) => x.id === t.ownerId)
        return r ? (
          <span className="flex items-center gap-2">
            <Avatar name={r.name} size={26} />
            <span className="text-xs font-semibold">{r.name.split(' ')[0]}</span>
          </span>
        ) : null
      },
    },
    { key: 'status', header: 'Status', render: (t) => <Badge tone={t.status === 'resolved' ? 'muted' : t.status === 'open' ? 'outline' : 'soft'}>{ticketStatusLabel[t.status]}</Badge> },
    {
      key: 'act',
      header: <span className="sr-only">Ações</span>,
      render: (t) => (
        <div className="flex items-center justify-end gap-1.5">
          {t.status !== 'resolved' && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                s.upsertTicket({ ...t, status: 'resolved' })
                const sub = s.subscriptions.find((x) => x.id === t.subscriptionId)
                const stillOpen = s.tickets.some((x) => x.subscriptionId === t.subscriptionId && x.id !== t.id && x.status !== 'resolved')
                if (sub?.status === 'ticket_open' && !stillOpen) s.upsertSubscription({ ...sub, status: 'active' })
                toast(`${t.id} resolvido`)
              }}
            >
              <CheckCircle2 size={13} aria-hidden /> Resolver
            </Button>
          )}
          <IconButton size="sm" label={`Editar ${t.id}`} onClick={() => setEditTicket(t)}>
            <Pencil size={13} />
          </IconButton>
          <IconButton size="sm" label={`Excluir ${t.id}`} onClick={() => setDel({ kind: 'ticket', id: t.id })}>
            <Trash2 size={13} />
          </IconButton>
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        badge="Pós-venda · Implantação, retenção & suporte"
        title={mode === 'assinaturas' ? 'Assinaturas & Pós-Venda' : 'Chamados de Suporte'}
        subtitle="Gráficas que já usam o Agenda Fit: implantação, fidelidade, renovação e suporte."
        actions={
          <Tabs
            label="Assinaturas ou chamados"
            value={mode}
            onChange={(v) => {
              setStatus('')
              navigate(v === 'assinaturas' ? '/pos-venda' : '/chamados')
            }}
            items={[
              { id: 'assinaturas', label: 'Assinaturas', count: s.subscriptions.length },
              { id: 'chamados', label: 'Chamados', count: k.openTickets },
            ]}
          />
        }
      />
      <div className="flex items-start gap-3 rounded-[18px] border border-brand-300 bg-brand-50 px-5 py-4 text-sm text-ink">
        <Zap size={18} className="mt-0.5 shrink-0 text-brand-ink" aria-hidden />
        <p>
          <span className="font-semibold">Integração automática</span> — assinaturas são ativadas no Pós-Venda assim que a oportunidade é marcada como Ganha no CRM.
        </p>
      </div>
      <KpiRow>
        <KpiCard label="Assinaturas ativas" icon={<Repeat size={17} />} value={k.active} caption={`${k.onboarding} em implantação`} />
        <KpiCard label="MRR (receita mensal)" icon={<Wallet size={17} />} tone="dark" prefix="R$" value={k.mrr.toLocaleString('pt-BR')} unit="/mês" caption={`${formatBRL(k.mrr * 12)} por ano`} />
        <KpiCard label="Fidelidade vence em 30 dias" icon={<CalendarClock size={17} />} tone="warning" highlight={k.expiring > 0} value={k.expiring} caption="Conversar sobre renovação" />
        <KpiCard label="Chamados em aberto" icon={<Headset size={17} />} tone={k.openTickets ? 'danger' : 'brand'} value={k.openTickets} caption="Suporte ao cliente" />
      </KpiRow>
      <Card className="flex flex-col gap-4 p-4 sm:p-5">
        <FilterBar info={mode === 'assinaturas' ? `Exibindo ${subs.length} de ${s.subscriptions.length} assinaturas` : `Exibindo ${tickets.length} de ${s.tickets.length} chamados`}>
          <SearchInput value={q} onChange={setQ} placeholder={mode === 'assinaturas' ? 'Buscar gráfica, código ASS ou plano…' : 'Buscar chamado, gráfica ou código…'} />
          <FilterSelect label="Status" value={status} onChange={setStatus} options={mode === 'assinaturas' ? options(subscriptionStatusLabel) : options(ticketStatusLabel)} />
          {mode === 'assinaturas' ? (
            <Button onClick={() => open({ kind: 'new-subscription' })}>
              <Plus size={16} aria-hidden /> Nova Assinatura
            </Button>
          ) : (
            <Button onClick={() => open({ kind: 'new-ticket' })}>
              <Plus size={16} aria-hidden /> Abrir Chamado
            </Button>
          )}
        </FilterBar>
        {mode === 'assinaturas' ? (
          <Table columns={subColumns} rows={subs} rowKey={(x) => x.id} caption="Assinaturas" empty={<EmptyState title="Nenhuma assinatura encontrada" />} />
        ) : (
          <Table columns={ticketColumns} rows={tickets} rowKey={(t) => t.id} caption="Chamados" empty={<EmptyState title="Nenhum chamado encontrado" />} />
        )}
      </Card>
      {editSub && <SubscriptionForm initial={editSub} onClose={() => setEditSub(null)} />}
      {editTicket && <TicketForm initial={editTicket} onClose={() => setEditTicket(null)} />}
      <ConfirmDialog
        open={!!del}
        onClose={() => setDel(null)}
        title={del?.kind === 'sub' ? 'Excluir assinatura' : 'Excluir chamado'}
        message={del?.kind === 'sub' ? `Excluir ${del.id}? Os chamados dela também serão excluídos.` : `Excluir ${del?.id}?`}
        onConfirm={() => {
          if (!del) return
          if (del.kind === 'sub') s.deleteSubscription(del.id)
          else s.deleteTicket(del.id)
          toast(`${del.id} excluído`, undefined, 'info')
        }}
      />
    </>
  )
}
