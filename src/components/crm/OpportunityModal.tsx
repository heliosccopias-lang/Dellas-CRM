import { useState } from 'react'
import { CalendarDays, FileSignature, MapPin, Pencil, Phone, Send, Sparkles, Trash2, X } from 'lucide-react'
import { generateDossierFor } from '../../services/ai'
import { planLabel, printShopTypeLabel, proposalStatusLabel } from '../../lib/labels'
import { cn, formatBRL, formatDate, formatRelative, uid } from '../../lib/utils'
import { useStore } from '../../store'
import { useUi } from '../../store/ui'
import { Avatar, Badge, Button, Card, ConfirmDialog, IconButton, Modal, Skeleton, Tabs, TextField, toast } from '../ui'
import { DossierView } from './DossierView'
import { StageSelector } from './StageSelector'
import { useMoveOpportunity } from './useMoveOpportunity'
import { OpportunityForm } from './OpportunityForm'

type Tab = 'resumo' | 'dossie' | 'proposta' | 'historico'

export function OpportunityModal({ id, initialTab = 'resumo', onClose }: { id: string; initialTab?: Tab; onClose: () => void }) {
  const s = useStore()
  const openModal = useUi((x) => x.open)
  const opp = s.opportunities.find((o) => o.id === id)
  const [tab, setTab] = useState<Tab>(initialTab)
  const [editing, setEditing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [generating, setGenerating] = useState(false)
  const { move, dialog } = useMoveOpportunity()
  if (!opp) return null
  const shop = s.printShops.find((p) => p.id === opp.printShopId)
  const owner = s.reps.find((r) => r.id === opp.ownerId)
  const dossier = s.dossiers.find((d) => d.id === opp.dossierId) ?? s.dossiers.find((d) => d.printShopId === opp.printShopId)
  const proposal = s.proposals.find((p) => p.opportunityId === opp.id)

  const generate = async () => {
    if (!shop) return
    setGenerating(true)
    const draft = await generateDossierFor(shop)
    const d = { ...draft, id: uid('d'), stage: 'visit_scheduled' as const, createdAt: new Date().toISOString() }
    s.upsertDossier(d)
    s.upsertOpportunity({ ...opp, dossierId: d.id })
    setGenerating(false)
    toast('Dossiê IA gerado', shop.name)
  }

  const header = (
    <div className="relative bg-dark-950 px-6 pt-5 pb-4 text-white">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-white/10 px-3 py-1 text-[10.5px] font-bold tracking-[0.1em] uppercase">{opp.id}</span>
            {shop && <span className="text-xs font-semibold text-white/60">{printShopTypeLabel[shop.type]}</span>}
          </div>
          <h2 id="opp-title" className="mt-2 text-2xl font-semibold tracking-[-0.02em]">
            {shop?.name}
          </h2>
          <p className="mt-0.5 text-sm text-white/70">
            Plano {planLabel[opp.planId]}
            {opp.units > 1 ? ` · ${opp.units} unidades` : ''} · Agenda Fit
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <IconButton tone="dark" label="Editar oportunidade" size="sm" onClick={() => setEditing(true)}>
            <Pencil size={14} />
          </IconButton>
          <IconButton tone="dark" label="Excluir oportunidade" size="sm" onClick={() => setConfirmDelete(true)}>
            <Trash2 size={14} />
          </IconButton>
          <IconButton tone="dark" label="Fechar" size="sm" onClick={onClose}>
            <X size={16} />
          </IconButton>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <p className="text-[34px] leading-none font-semibold tracking-[-0.02em]">
          <span className="text-lg font-medium text-white/60">R$ </span>
          {opp.monthlyValue.toLocaleString('pt-BR')}
          <span className="text-base font-light text-white/60">/mês</span>
          <span className="ml-3 text-sm font-medium text-white/50">{formatBRL(opp.monthlyValue * 12)}/ano</span>
        </p>
      </div>
      <Tabs
        className="mt-4"
        variant="dark"
        label="Seções da oportunidade"
        value={tab}
        onChange={setTab}
        items={[
          { id: 'resumo', label: '1. Resumo' },
          { id: 'dossie', label: '2. Dossiê IA' },
          { id: 'proposta', label: '3. Proposta & Assinatura' },
          { id: 'historico', label: '4. Histórico', count: opp.history.length },
        ]}
      />
    </div>
  )

  return (
    <>
      <Modal open onClose={onClose} header={header} size="lg" labelledBy="opp-title">
        <div className="p-6" role="tabpanel">
          {tab === 'resumo' && (
            <div className="flex flex-col gap-5">
              <div>
                <p className="mb-2 text-[11px] font-bold tracking-[0.08em] text-muted uppercase">Etapa do funil</p>
                <StageSelector value={opp.stage} onChange={(st) => move(opp.id, st)} />
                {opp.stage === 'lost' && opp.lostReason && <p className="mt-2 text-xs font-semibold text-danger">Motivo da perda: {opp.lostReason}</p>}
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Card inner className="p-5">
                  <p className="text-[11px] font-bold tracking-[0.08em] text-muted uppercase">Contato do cliente</p>
                  <p className="mt-2 font-semibold text-ink">{shop?.mainContact.name}</p>
                  <p className="text-xs font-semibold text-brand-ink">{shop?.mainContact.role}</p>
                  <p className="mt-2 flex items-center gap-1.5 text-sm text-body">
                    <Phone size={13} aria-hidden /> {shop?.mainContact.phone}
                  </p>
                  <p className="text-sm text-body">{shop?.mainContact.email}</p>
                  {shop && (
                    <button type="button" className="mt-3 text-xs font-semibold text-brand-ink hover:underline" onClick={() => openModal({ kind: 'print-shop', id: shop.id })}>
                      Abrir Ficha 360º da gráfica →
                    </button>
                  )}
                </Card>
                <Card inner className="p-5">
                  <p className="text-[11px] font-bold tracking-[0.08em] text-muted uppercase">Responsável & fechamento</p>
                  {owner && (
                    <div className="mt-2 flex items-center gap-2">
                      <Avatar name={owner.name} size={30} />
                      <div className="leading-tight">
                        <p className="text-sm font-semibold text-ink">{owner.name}</p>
                        <p className="text-[11px] text-muted">{owner.role}</p>
                      </div>
                    </div>
                  )}
                  <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <dt className="text-xs text-muted">Previsão de fechamento</dt>
                      <dd className="font-semibold text-ink">{formatDate(opp.expectedClose)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted">Probabilidade</dt>
                      <dd className="font-semibold text-ink">{opp.probability}%</dd>
                    </div>
                  </dl>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-white">
                    <div className="h-full rounded-full bg-brand" style={{ width: `${opp.probability}%` }} />
                  </div>
                </Card>
              </div>
              <Card inner className="flex flex-col gap-2 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[11px] font-bold tracking-[0.08em] text-muted uppercase">Visita</p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-ink">
                    <CalendarDays size={14} aria-hidden /> {opp.visitAt ? formatRelative(opp.visitAt) : 'Sem visita agendada'}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                    <MapPin size={12} aria-hidden /> {shop ? `${shop.address} · ${shop.neighborhood}, ${shop.city}/SP` : '—'}
                  </p>
                </div>
                <VisitScheduler
                  value={opp.visitAt}
                  onSave={(v) => {
                    s.upsertOpportunity({
                      ...opp,
                      visitAt: v,
                      stage: opp.stage === 'contact' ? 'visit' : opp.stage,
                      probability: opp.stage === 'contact' ? Math.max(opp.probability, 50) : opp.probability,
                      history: [...opp.history, { id: uid('h'), at: new Date().toISOString(), text: `Visita agendada para ${formatRelative(v)}`, by: s.reps.find((r) => r.id === s.currentUserId)?.name }],
                    })
                    toast('Visita agendada', formatRelative(v))
                  }}
                />
              </Card>
            </div>
          )}

          {tab === 'dossie' &&
            (generating ? (
              <div className="flex flex-col gap-3" aria-busy>
                <p className="flex items-center gap-2 text-sm font-semibold text-brand-ink">
                  <Sparkles size={15} className="animate-pulse" aria-hidden /> Gerando dossiê…
                </p>
                <Skeleton className="h-24" />
                <Skeleton className="h-28" />
                <Skeleton className="h-20" />
              </div>
            ) : dossier ? (
              <DossierView dossier={dossier} shop={shop} />
            ) : (
              <div className="hatch-soft flex flex-col items-center gap-3 rounded-[18px] border border-dashed border-brand-300 p-10 text-center">
                <p className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-ink">Esta oportunidade ainda não tem Dossiê IA</p>
                <Button onClick={generate}>
                  <Sparkles size={15} aria-hidden /> Gerar Dossiê IA
                </Button>
              </div>
            ))}

          {tab === 'proposta' &&
            (proposal ? (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold tracking-[0.08em] text-muted uppercase">Proposta comercial {proposal.id}</p>
                    <p className="mt-1 text-lg font-semibold text-ink">
                      Agenda Fit · Plano {planLabel[proposal.planId]}
                      {proposal.units > 1 ? ` · ${proposal.units} unidades` : ''}
                    </p>
                  </div>
                  <Badge tone={proposal.status === 'draft' ? 'hatch' : proposal.status === 'signed' ? 'dark' : 'soft'} className="!px-3 !py-1">
                    {proposalStatusLabel[proposal.status]}
                  </Badge>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_260px]">
                  <Card inner className="p-5">
                    <p className="text-[11px] font-bold tracking-[0.08em] text-muted uppercase">Escopo</p>
                    <ul className="mt-2 flex flex-col gap-1.5">
                      {proposal.scope.map((x) => (
                        <li key={x} className="flex gap-2 text-sm text-body">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden />
                          {x}
                        </li>
                      ))}
                    </ul>
                  </Card>
                  <div className="flex flex-col gap-3 rounded-[18px] bg-dark-950 p-5 text-white">
                    <div>
                      <p className="text-[11px] font-bold tracking-[0.08em] text-white/60 uppercase">Valor total</p>
                      <p className="text-3xl font-semibold tracking-[-0.02em]">
                        {formatBRL(proposal.monthlyValue)}
                        <span className="text-sm font-light text-white/60">/mês</span>
                      </p>
                      <p className="text-xs text-white/60">{formatBRL(proposal.monthlyValue * 12)} em 12 meses</p>
                    </div>
                    <div>
                      <p className="text-[11px] font-bold tracking-[0.08em] text-white/60 uppercase">Condições de pagamento</p>
                      <p className="text-sm">{proposal.paymentTerms}</p>
                    </div>
                    <div>
                      <p className="text-[11px] font-bold tracking-[0.08em] text-white/60 uppercase">Validade</p>
                      <p className="text-sm">
                        {proposal.validityDays} dias · até {formatDate(new Date(new Date(proposal.createdAt).getTime() + proposal.validityDays * 86400000).toISOString())}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap justify-end gap-2">
                  {proposal.status === 'draft' && (
                    <Button variant="secondary" onClick={() => s.updateProposal({ ...proposal, status: 'sent' })}>
                      <Send size={15} aria-hidden /> Marcar como enviada
                    </Button>
                  )}
                  {(proposal.status === 'draft' || proposal.status === 'sent') && (
                    <Button
                      onClick={() => {
                        s.updateProposal({ ...proposal, status: 'signing' })
                        if (opp.stage === 'contact' || opp.stage === 'visit') move(opp.id, 'proposal')
                        toast('Proposta enviada para assinatura eletrônica', `${shop?.mainContact.name} receberá o link por e-mail (simulado).`)
                      }}
                    >
                      <FileSignature size={15} aria-hidden /> Enviar para assinatura eletrônica
                    </Button>
                  )}
                  {proposal.status === 'signing' && (
                    <Button
                      variant="dark"
                      onClick={() => {
                        s.updateProposal({ ...proposal, status: 'signed' })
                        move(opp.id, 'won')
                      }}
                    >
                      Registrar assinatura e marcar como Ganho
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <div className="hatch-soft flex flex-col items-center gap-3 rounded-[18px] border border-dashed border-brand-300 p-10 text-center">
                <p className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-ink">Nenhuma proposta gerada ainda</p>
                <Button
                  onClick={() => {
                    s.ensureProposal(opp.id)
                    toast('Proposta gerada', 'Rascunho pronto com base no plano e nas unidades.')
                  }}
                >
                  Gerar proposta (Plano {planLabel[opp.planId]})
                </Button>
              </div>
            ))}

          {tab === 'historico' && (
            <ol className="relative flex flex-col gap-4 border-l-2 border-line pl-5">
              {[...opp.history].reverse().map((h) => (
                <li key={h.id} className="relative">
                  <span className="absolute top-1.5 -left-[27px] h-3 w-3 rounded-full border-2 border-white bg-brand" aria-hidden />
                  <p className="text-sm font-semibold text-ink">{h.text}</p>
                  <p className="text-xs text-muted">
                    {formatRelative(h.at)}
                    {h.by ? ` · ${h.by}` : ''}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </div>
      </Modal>
      {dialog}
      {editing && <OpportunityForm initial={opp} onClose={() => setEditing(false)} />}
      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Excluir oportunidade"
        message={`Excluir ${opp.id} (${shop?.name})? A proposta vinculada também será excluída.`}
        onConfirm={() => {
          s.deleteOpportunity(opp.id)
          toast(`${opp.id} excluída`, undefined, 'info')
          onClose()
        }}
      />
    </>
  )
}

function VisitScheduler({ value, onSave }: { value?: string; onSave: (iso: string) => void }) {
  const [open, setOpen] = useState(false)
  const toLocal = (iso?: string) => {
    const d = iso ? new Date(iso) : new Date(Date.now() + 86400000)
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
    return d.toISOString().slice(0, 16)
  }
  const [v, setV] = useState(toLocal(value))
  if (!open)
    return (
      <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
        {value ? 'Reagendar visita' : 'Agendar visita'}
      </Button>
    )
  return (
    <div className={cn('flex flex-wrap items-end gap-2')}>
      <TextField label="Data e hora" type="datetime-local" value={v} onChange={(e) => setV(e.target.value)} />
      <Button
        size="sm"
        onClick={() => {
          onSave(new Date(v).toISOString())
          setOpen(false)
        }}
      >
        Salvar
      </Button>
    </div>
  )
}
