import { useState, type FormEvent } from 'react'
import { Button, Modal, SelectField, TextField, toast } from '../../components/ui'
import { activityTypeLabel, options, priorityLabel } from '../../lib/labels'
import { uid } from '../../lib/utils'
import { useStore } from '../../store'
import type { Activity, ActivityType } from '../../types'

const toLocal = (iso: string) => {
  const d = new Date(iso)
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 16)
}

export function ActivityForm({ initial, onClose }: { initial?: Activity; onClose: () => void }) {
  const s = useStore()
  const [f, setF] = useState({
    title: initial?.title ?? '',
    type: (initial?.type ?? 'ligacao') as ActivityType,
    printShopId: initial?.printShopId ?? s.printShops[0]?.id ?? '',
    ownerId: initial?.ownerId ?? s.currentUserId,
    dueAt: toLocal(initial?.dueAt ?? new Date(Date.now() + 86400000).toISOString()),
    priority: (initial?.priority ?? 'medium') as Activity['priority'],
  })
  const submit = (e: FormEvent) => {
    e.preventDefault()
    s.upsertActivity({ id: initial?.id ?? uid('a'), done: initial?.done ?? false, ...f, title: f.title.trim(), dueAt: new Date(f.dueAt).toISOString() })
    toast(initial ? 'Atividade atualizada' : 'Atividade criada', f.title)
    onClose()
  }
  return (
    <Modal
      open
      onClose={onClose}
      title={initial ? 'Editar atividade' : 'Nova atividade'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="act-form" disabled={!f.title.trim()}>
            Salvar
          </Button>
        </>
      }
    >
      <form id="act-form" onSubmit={submit} className="grid grid-cols-1 gap-4 px-6 py-5 sm:grid-cols-2">
        <TextField className="sm:col-span-2" label="Título" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Ex.: Visita — demonstração do Agenda Fit" />
        <SelectField label="Tipo" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as ActivityType })} options={options(activityTypeLabel)} />
        <SelectField label="Prioridade" value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value as Activity['priority'] })} options={options(priorityLabel)} />
        <SelectField className="sm:col-span-2" label="Gráfica" value={f.printShopId} onChange={(e) => setF({ ...f, printShopId: e.target.value })} options={s.printShops.map((p) => ({ value: p.id, label: `${p.name} — ${p.city}` }))} />
        <SelectField label="Responsável" value={f.ownerId} onChange={(e) => setF({ ...f, ownerId: e.target.value })} options={s.reps.map((r) => ({ value: r.id, label: r.name }))} />
        <TextField label="Data e hora" type="datetime-local" value={f.dueAt} onChange={(e) => setF({ ...f, dueAt: e.target.value })} />
      </form>
    </Modal>
  )
}
