import { useState, type FormEvent } from 'react'
import { Button, Modal, SelectField, TextField, toast } from '../../components/ui'
import { options, priorityLabel, ticketStatusLabel } from '../../lib/labels'
import { useStore } from '../../store'
import type { Ticket, TicketPriority, TicketStatus } from '../../types'

export function TicketForm({ initial, subscriptionId, onClose }: { initial?: Ticket; subscriptionId?: string; onClose: () => void }) {
  const s = useStore()
  const subs = s.subscriptions
  const [f, setF] = useState({
    subscriptionId: initial?.subscriptionId ?? subscriptionId ?? subs[0]?.id ?? '',
    title: initial?.title ?? '',
    priority: (initial?.priority ?? 'medium') as TicketPriority,
    ownerId: initial?.ownerId ?? s.reps.find((r) => r.team === 'pos_venda')?.id ?? s.currentUserId,
    status: (initial?.status ?? 'open') as TicketStatus,
  })
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const sub = subs.find((x) => x.id === f.subscriptionId)!
    const max = s.tickets.reduce((m, t) => Math.max(m, Number(t.id.replace(/\D/g, '')) || 0), 300)
    const t: Ticket = {
      id: initial?.id ?? `CH-${max + 1}`,
      subscriptionId: sub.id,
      printShopId: sub.printShopId,
      title: f.title.trim(),
      priority: f.priority,
      ownerId: f.ownerId,
      status: f.status,
      openedAt: initial?.openedAt ?? new Date().toISOString(),
    }
    s.upsertTicket(t)
    // assinatura reflete chamado aberto
    const open = s.tickets.filter((x) => x.subscriptionId === sub.id && x.id !== t.id && x.status !== 'resolved').length + (t.status !== 'resolved' ? 1 : 0)
    if (open > 0 && sub.status === 'active') s.upsertSubscription({ ...sub, status: 'ticket_open' })
    if (open === 0 && sub.status === 'ticket_open') s.upsertSubscription({ ...sub, status: 'active' })
    toast(initial ? `${t.id} atualizado` : `Chamado ${t.id} aberto`, s.printShops.find((p) => p.id === t.printShopId)?.name)
    onClose()
  }
  return (
    <Modal
      open
      onClose={onClose}
      title={initial ? `Editar ${initial.id}` : 'Abrir Chamado de Suporte'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="ticket-form" disabled={!f.title.trim() || !f.subscriptionId}>
            {initial ? 'Salvar' : 'Abrir chamado'}
          </Button>
        </>
      }
    >
      <form id="ticket-form" onSubmit={submit} className="grid grid-cols-1 gap-4 px-6 py-5 sm:grid-cols-2">
        <SelectField
          className="sm:col-span-2"
          label="Assinatura / gráfica"
          value={f.subscriptionId}
          onChange={(e) => setF({ ...f, subscriptionId: e.target.value })}
          options={subs.map((x) => ({ value: x.id, label: `${x.id} — ${s.printShops.find((p) => p.id === x.printShopId)?.name ?? ''}` }))}
        />
        <TextField className="sm:col-span-2" label="Título" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Ex.: Lembrete de retirada não enviado" />
        <SelectField label="Prioridade" value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value as TicketPriority })} options={options(priorityLabel)} />
        <SelectField label="Status" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as TicketStatus })} options={options(ticketStatusLabel)} />
        <SelectField className="sm:col-span-2" label="Responsável" value={f.ownerId} onChange={(e) => setF({ ...f, ownerId: e.target.value })} options={s.reps.map((r) => ({ value: r.id, label: `${r.name} — ${r.role}` }))} />
      </form>
    </Modal>
  )
}
