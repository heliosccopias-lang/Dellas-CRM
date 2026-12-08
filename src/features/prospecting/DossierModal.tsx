import { useState } from 'react'
import { CalendarCheck, PhoneCall, Sparkles, Trash2, X } from 'lucide-react'
import { DossierView } from '../../components/crm'
import { Avatar, Badge, Button, IconButton, Modal, TextField, toast } from '../../components/ui'
import { DOSSIER_STAGES, planLabel } from '../../lib/labels'
import { formatRelative } from '../../lib/utils'
import { useStore } from '../../store'
import { useUi } from '../../store/ui'

const defaultVisit = () => {
  const d = new Date(Date.now() + 2 * 86400000)
  d.setHours(10, 0, 0, 0)
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 16)
}

export function DossierModal({ id, onClose, schedule = false }: { id: string; onClose: () => void; schedule?: boolean }) {
  const s = useStore()
  const openModal = useUi((x) => x.open)
  const d = s.dossiers.find((x) => x.id === id)
  const [picking, setPicking] = useState(schedule)
  const [visit, setVisit] = useState(defaultVisit())
  if (!d) return null
  const shop = s.printShops.find((p) => p.id === d.printShopId)
  const stage = DOSSIER_STAGES.find((x) => x.id === d.stage)

  const header = (
    <div className="flex items-start justify-between gap-3 border-b border-line px-6 py-5">
      <div className="flex min-w-0 items-center gap-3">
        <Avatar name={shop?.name ?? '?'} size={48} />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone="dark" className="!text-[10px]">
              <Sparkles size={10} aria-hidden /> DOSSIÊ IA
            </Badge>
            <Badge tone="soft">{d.icpScore}% ICP Match</Badge>
            <Badge tone="outline">{stage?.label}</Badge>
          </div>
          <h2 id="dossier-title" className="mt-1.5 truncate text-xl font-semibold tracking-[-0.01em] text-ink">
            {shop?.name}
          </h2>
          <p className="text-xs text-muted">
            Plano sugerido {planLabel[d.suggestedPlanId]} · gerado {formatRelative(d.createdAt)}
          </p>
        </div>
      </div>
      <IconButton label="Fechar" size="sm" onClick={onClose}>
        <X size={16} />
      </IconButton>
    </div>
  )

  const advance = () => {
    const opp = s.advanceDossierToCrm(d.id, new Date(visit).toISOString())
    toast(`Visita marcada · ${opp.id} no CRM`, `${shop?.name} — ${formatRelative(opp.visitAt!)}`)
    onClose()
    openModal({ kind: 'opportunity', id: opp.id })
  }

  return (
    <Modal
      open
      onClose={onClose}
      header={header}
      size="lg"
      labelledBy="dossier-title"
      footer={
        picking ? (
          <div className="flex w-full flex-wrap items-end justify-end gap-2">
            <TextField label="Data e hora da visita" type="datetime-local" value={visit} onChange={(e) => setVisit(e.target.value)} />
            <Button variant="secondary" onClick={() => setPicking(false)}>
              Voltar
            </Button>
            <Button onClick={advance}>
              <CalendarCheck size={15} aria-hidden /> Confirmar visita & avançar
            </Button>
          </div>
        ) : (
          <>
            {d.stage !== 'discarded' && (
              <Button
                variant="ghost"
                className="mr-auto text-danger"
                onClick={() => {
                  s.moveDossier(d.id, 'discarded')
                  toast('Prospect descartado', shop?.name, 'info')
                  onClose()
                }}
              >
                <Trash2 size={15} aria-hidden /> Descartar
              </Button>
            )}
            {d.stage === 'dossier_ready' && (
              <Button
                variant="secondary"
                onClick={() => {
                  s.moveDossier(d.id, 'contacting')
                  toast('Movido para “Em contato”', shop?.name, 'info')
                }}
              >
                <PhoneCall size={15} aria-hidden /> Marcar em contato
              </Button>
            )}
            <Button variant="secondary" onClick={onClose}>
              Fechar
            </Button>
            <Button onClick={() => setPicking(true)}>
              <CalendarCheck size={15} aria-hidden /> Marcar Visita & Avançar CRM
            </Button>
          </>
        )
      }
    >
      <div className="p-6">
        <DossierView dossier={d} shop={shop} />
      </div>
    </Modal>
  )
}
