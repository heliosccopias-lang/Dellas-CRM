import { useState } from 'react'
import { AtSign, Globe, Mail, MapPin, Pencil, Phone, Plus, Sparkles, Star, Trash2, X } from 'lucide-react'
import { DossierView } from '../../components/crm'
import { Badge, Button, Card, ConfirmDialog, EmptyState, IconButton, Modal, Tabs, toast } from '../../components/ui'
import {
  activityTypeLabel,
  originLabel,
  planLabel,
  printShopStatusLabel,
  printShopTypeLabel,
  priorityLabel,
  proposalStatusLabel,
  stageColor,
  stageLabel,
  subscriptionStatusLabel,
  ticketStatusLabel,
} from '../../lib/labels'
import { formatBRL, formatDate, formatRelative } from '../../lib/utils'
import { useStore } from '../../store'
import { useUi } from '../../store/ui'
import { PrintShopForm } from './PrintShopForm'

type Tab = 'resumo' | 'prospeccao' | 'oportunidades' | 'propostas' | 'assinatura' | 'suporte' | 'atividades' | 'historico'

export function PrintShop360Modal({ id, onClose }: { id: string; onClose: () => void }) {
  const s = useStore()
  const openModal = useUi((x) => x.open)
  const [tab, setTab] = useState<Tab>('resumo')
  const [editing, setEditing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const shop = s.printShops.find((p) => p.id === id)
  if (!shop) return null

  const opps = s.opportunities.filter((o) => o.printShopId === id)
  const openOpp = opps.find((o) => o.stage !== 'won' && o.stage !== 'lost')
  const dossier = s.dossiers.find((d) => d.printShopId === id)
  const proposals = s.proposals.filter((p) => opps.some((o) => o.id === p.opportunityId))
  const subs = s.subscriptions.filter((x) => x.printShopId === id)
  const sub = subs[0]
  const tickets = s.tickets.filter((t) => t.printShopId === id)
  const activities = s.activities.filter((a) => a.printShopId === id).sort((a, b) => b.dueAt.localeCompare(a.dueAt))
  const history = opps.flatMap((o) => o.history.map((h) => ({ ...h, opp: o.id }))).sort((a, b) => b.at.localeCompare(a.at))
  const owner = s.reps.find((r) => r.id === shop.ownerId)

  const header = (
    <div className="bg-dark-950 px-6 pt-5 pb-4 text-white">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="rounded-full bg-brand px-3 py-1 text-[10.5px] font-bold tracking-[0.1em] text-on-brand uppercase">Ficha 360º da gráfica</span>
          <h2 id="shop-title" className="mt-3 text-2xl font-semibold tracking-[-0.02em]">
            {shop.name}
          </h2>
          <p className="mt-1 text-sm text-white/70">
            {shop.cnpj} · {printShopTypeLabel[shop.type]} · {shop.units > 1 ? `${shop.units} unidades` : '1 unidade'} · {shop.city}/SP
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <IconButton tone="dark" size="sm" label="Editar gráfica" onClick={() => setEditing(true)}>
            <Pencil size={14} />
          </IconButton>
          <IconButton tone="dark" size="sm" label="Excluir gráfica" onClick={() => setConfirmDelete(true)}>
            <Trash2 size={14} />
          </IconButton>
          <IconButton tone="dark" size="sm" label="Fechar" onClick={onClose}>
            <X size={16} />
          </IconButton>
        </div>
      </div>
      <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-white/85">
          <span>
            <span className="font-semibold text-white">{shop.mainContact.name}</span> · {shop.mainContact.role}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Phone size={13} aria-hidden /> {shop.mainContact.phone}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Mail size={13} aria-hidden /> {shop.mainContact.email}
          </span>
          {shop.website && (
            <span className="inline-flex items-center gap-1.5">
              <Globe size={13} aria-hidden /> {shop.website}
            </span>
          )}
          {shop.instagram && (
            <span className="inline-flex items-center gap-1.5">
              <AtSign size={13} aria-hidden /> {shop.instagram}
            </span>
          )}
          {shop.googleMapsUrl && (
            <a href={shop.googleMapsUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-brand-300 hover:underline">
              <MapPin size={13} aria-hidden /> Google Maps
              {shop.googleRating ? (
                <span className="inline-flex items-center gap-0.5">
                  · <Star size={12} className="fill-brand-300" aria-hidden /> {shop.googleRating.toLocaleString('pt-BR')}
                </span>
              ) : null}
            </a>
          )}
        </div>
        <div className="flex shrink-0 gap-2">
          <Button size="sm" onClick={() => openModal({ kind: 'new-opportunity', printShopId: shop.id })}>
            <Plus size={14} aria-hidden /> Nova Oportunidade
          </Button>
          <Button size="sm" variant="secondary" onClick={() => openModal({ kind: 'new-subscription', printShopId: shop.id })}>
            <Plus size={14} aria-hidden /> Nova Assinatura
          </Button>
        </div>
      </div>
      <Tabs
        className="mt-4"
        variant="dark"
        label="Seções da ficha"
        value={tab}
        onChange={setTab}
        items={[
          { id: 'resumo', label: 'Resumo' },
          { id: 'prospeccao', label: 'Prospecção (IA)' },
          { id: 'oportunidades', label: 'Oportunidades', count: opps.length },
          { id: 'propostas', label: 'Propostas', count: proposals.length },
          { id: 'assinatura', label: 'Assinatura', count: subs.length },
          { id: 'suporte', label: 'Suporte', count: tickets.length },
          { id: 'atividades', label: 'Atividades', count: activities.length },
          { id: 'historico', label: 'Histórico' },
        ]}
      />
    </div>
  )

  const oppRow = (o: (typeof opps)[number]) => (
    <button
      key={o.id}
      type="button"
      onClick={() => openModal({ kind: 'opportunity', id: o.id })}
      className="flex w-full items-center justify-between gap-3 rounded-[18px] border border-line bg-white p-4 text-left hover:border-brand-300"
    >
      <div>
        <p className="text-xs font-bold text-muted">{o.id}</p>
        <p className="font-semibold text-ink">
          Plano {planLabel[o.planId]}
          {o.units > 1 ? ` · ${o.units} unidades` : ''}
        </p>
        <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-body">
          <span className="h-2 w-2 rounded-full" style={{ background: stageColor[o.stage] }} aria-hidden /> {stageLabel[o.stage]} · {o.probability}%
        </p>
      </div>
      <p className="text-right font-bold text-money">
        {formatBRL(o.monthlyValue)}
        <span className="block text-[11px] font-light text-muted">/mês</span>
      </p>
    </button>
  )

  return (
    <>
      <Modal open onClose={onClose} header={header} size="xl" labelledBy="shop-title">
        <div className="p-6" role="tabpanel">
          {tab === 'resumo' && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <Card inner className="flex flex-col gap-3 p-5">
                <p className="text-[11px] font-bold tracking-[0.08em] text-muted uppercase">Oportunidade em aberto</p>
                {openOpp ? oppRow(openOpp) : <EmptyState compact title="Nenhuma em aberto" />}
                <div className="mt-auto flex flex-wrap gap-1.5 pt-1">
                  <Badge tone="outline">{printShopStatusLabel[shop.status]}</Badge>
                  <Badge tone="outline">Origem: {originLabel[shop.origin]}</Badge>
                  {owner && <Badge tone="outline">Consultor: {owner.name}</Badge>}
                </div>
              </Card>
              <Card inner className="flex flex-col gap-3 p-5">
                <p className="text-[11px] font-bold tracking-[0.08em] text-muted uppercase">Assinatura ativa & recorrência</p>
                {sub ? (
                  <div className="rounded-[18px] bg-dark-950 p-4 text-white">
                    <p className="text-xs font-bold text-white/60">{sub.id}</p>
                    <p className="mt-1 font-semibold">Plano {planLabel[sub.planId]}</p>
                    <p className="mt-2 text-2xl font-semibold">
                      {formatBRL(sub.monthlyValue)}
                      <span className="text-sm font-light text-white/60">/mês</span>
                    </p>
                    <p className="mt-2 text-xs text-white/70">
                      Início {formatDate(sub.startDate)} · Fidelidade até {formatDate(sub.commitmentEndDate)}
                    </p>
                    <Badge tone="brand" className="mt-3">
                      {subscriptionStatusLabel[sub.status]}
                    </Badge>
                  </div>
                ) : (
                  <EmptyState compact title="Ainda não é cliente" description="A assinatura nasce quando a oportunidade é ganha." />
                )}
              </Card>
              <Card inner className="flex flex-col gap-3 p-5">
                <p className="text-[11px] font-bold tracking-[0.08em] text-muted uppercase">Atividades recentes & histórico</p>
                <ul className="flex flex-col gap-2.5">
                  {[...activities.slice(0, 2).map((a) => ({ id: a.id, text: a.title, at: a.dueAt })), ...history.slice(0, 3).map((h) => ({ id: h.id, text: h.text, at: h.at }))]
                    .slice(0, 5)
                    .map((x) => (
                      <li key={x.id} className="text-sm">
                        <p className="font-semibold text-ink">{x.text}</p>
                        <p className="text-xs text-muted">{formatRelative(x.at)}</p>
                      </li>
                    ))}
                </ul>
              </Card>
            </div>
          )}

          {tab === 'prospeccao' &&
            (dossier ? (
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="dark">
                    <Sparkles size={11} aria-hidden /> DOSSIÊ IA
                  </Badge>
                  <Badge tone="soft">{dossier.icpScore}% ICP Match</Badge>
                </div>
                <DossierView dossier={dossier} shop={shop} />
              </div>
            ) : (
              <EmptyState
                title="Sem dossiê de prospecção"
                description="Gere um Dossiê IA a partir de uma oportunidade ou pela tela de Prospecção."
                action={
                  <Button size="sm" onClick={() => openModal({ kind: 'new-prospect' })}>
                    Novo Prospect (IA)
                  </Button>
                }
              />
            ))}

          {tab === 'oportunidades' && <div className="flex flex-col gap-2.5">{opps.length ? opps.map(oppRow) : <EmptyState title="Nenhuma oportunidade" />}</div>}

          {tab === 'propostas' && (
            <div className="flex flex-col gap-2.5">
              {proposals.length ? (
                proposals.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => openModal({ kind: 'opportunity', id: p.opportunityId, tab: 'proposta' })}
                    className="flex items-center justify-between gap-3 rounded-[18px] border border-line bg-white p-4 text-left hover:border-brand-300"
                  >
                    <div>
                      <p className="text-xs font-bold text-muted">
                        {p.id} · {p.opportunityId}
                      </p>
                      <p className="font-semibold text-ink">Plano {planLabel[p.planId]}</p>
                      <p className="text-xs text-muted">Validade {p.validityDays} dias</p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <Badge tone={p.status === 'draft' ? 'hatch' : 'outline'}>{proposalStatusLabel[p.status]}</Badge>
                      <span className="font-bold text-money">{formatBRL(p.monthlyValue)}/mês</span>
                    </div>
                  </button>
                ))
              ) : (
                <EmptyState title="Nenhuma proposta" />
              )}
            </div>
          )}

          {tab === 'assinatura' && (
            <div className="flex flex-col gap-2.5">
              {subs.length ? (
                subs.map((x) => (
                  <Card inner key={x.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <div>
                      <p className="text-xs font-bold text-muted">{x.id}</p>
                      <p className="font-semibold text-ink">Plano {planLabel[x.planId]}</p>
                      <p className="text-xs text-muted">
                        Início {formatDate(x.startDate)} · Fidelidade até {formatDate(x.commitmentEndDate)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge tone="soft">{subscriptionStatusLabel[x.status]}</Badge>
                      <span className="font-bold text-money">{formatBRL(x.monthlyValue)}/mês</span>
                    </div>
                  </Card>
                ))
              ) : (
                <EmptyState title="Sem assinatura" description="Cadastre manualmente ou ganhe a oportunidade no CRM." />
              )}
            </div>
          )}

          {tab === 'suporte' && (
            <div className="flex flex-col gap-2.5">
              {tickets.length ? (
                tickets.map((t) => (
                  <Card inner key={t.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <div>
                      <p className="text-xs font-bold text-muted">
                        {t.id} · {t.subscriptionId}
                      </p>
                      <p className="font-semibold text-ink">{t.title}</p>
                      <p className="text-xs text-muted">Aberto {formatRelative(t.openedAt)}</p>
                    </div>
                    <div className="flex gap-2">
                      <Badge tone={t.priority === 'high' ? 'danger' : t.priority === 'medium' ? 'warning' : 'muted'}>{priorityLabel[t.priority]}</Badge>
                      <Badge tone="outline">{ticketStatusLabel[t.status]}</Badge>
                    </div>
                  </Card>
                ))
              ) : (
                <EmptyState title="Nenhum chamado" />
              )}
            </div>
          )}

          {tab === 'atividades' && (
            <div className="flex flex-col gap-2.5">
              {activities.length ? (
                activities.map((a) => (
                  <Card inner key={a.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <div>
                      <p className="font-semibold text-ink">{a.title}</p>
                      <p className="text-xs text-muted">
                        {activityTypeLabel[a.type]} · {formatRelative(a.dueAt)}
                      </p>
                    </div>
                    <Badge tone={a.done ? 'muted' : 'soft'}>{a.done ? 'Concluída' : 'Pendente'}</Badge>
                  </Card>
                ))
              ) : (
                <EmptyState title="Nenhuma atividade" />
              )}
            </div>
          )}

          {tab === 'historico' && (
            <ol className="flex flex-col gap-4 border-l-2 border-line pl-5">
              {history.length ? (
                history.map((h) => (
                  <li key={h.id} className="relative">
                    <span className="absolute top-1.5 -left-[27px] h-3 w-3 rounded-full border-2 border-white bg-brand" aria-hidden />
                    <p className="text-sm font-semibold text-ink">{h.text}</p>
                    <p className="text-xs text-muted">
                      {formatRelative(h.at)} · {h.opp}
                      {h.by ? ` · ${h.by}` : ''}
                    </p>
                  </li>
                ))
              ) : (
                <li className="text-sm text-muted">Sem histórico.</li>
              )}
              <li className="relative">
                <span className="absolute top-1.5 -left-[27px] h-3 w-3 rounded-full border-2 border-white bg-dark-950" aria-hidden />
                <p className="text-sm font-semibold text-ink">Gráfica cadastrada (origem: {originLabel[shop.origin]})</p>
                <p className="text-xs text-muted">{formatDate(shop.createdAt)}</p>
              </li>
            </ol>
          )}
        </div>
      </Modal>
      {editing && <PrintShopForm initial={shop} onClose={() => setEditing(false)} />}
      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Excluir gráfica"
        message={`Excluir ${shop.name}? Dossiês, oportunidades e atividades dela também serão excluídos.`}
        onConfirm={() => {
          s.deletePrintShop(shop.id)
          toast('Gráfica excluída', shop.name, 'info')
          onClose()
        }}
      />
    </>
  )
}
