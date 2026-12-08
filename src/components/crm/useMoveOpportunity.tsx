import { useState } from 'react'
import { stageLabel } from '../../lib/labels'
import { useStore } from '../../store'
import type { OpportunityStage } from '../../types'
import { Button, Chip, Modal, TextField, toast } from '../ui'

const REASONS = ['Preço', 'Já usa planilha', 'Já usa outro sistema', 'Dono sem tempo para a visita', 'Fechou a loja']

/** Move a oportunidade de etapa. Ao perder, pede o motivo; ao ganhar, avisa que a assinatura foi criada. */
export function useMoveOpportunity() {
  const moveOpportunity = useStore((s) => s.moveOpportunity)
  const [pendingLost, setPendingLost] = useState<string | null>(null)
  const [reason, setReason] = useState('')

  const move = (id: string, stage: OpportunityStage) => {
    if (stage === 'lost') {
      setReason('')
      setPendingLost(id)
      return
    }
    const sub = moveOpportunity(id, stage)
    if (stage === 'won') {
      toast(
        sub ? `Assinatura ${sub.id} criada em Pós-Venda` : 'Oportunidade marcada como ganha',
        sub ? 'A gráfica entrou em implantação. Veja em Assinaturas & Pós-Venda.' : undefined,
      )
    } else toast(`${id} movida para “${stageLabel[stage]}”`, undefined, 'info')
  }

  const dialog = (
    <Modal
      open={!!pendingLost}
      onClose={() => setPendingLost(null)}
      title="Motivo da perda"
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={() => setPendingLost(null)}>
            Cancelar
          </Button>
          <Button
            variant="danger"
            disabled={!reason.trim()}
            onClick={() => {
              moveOpportunity(pendingLost!, 'lost', reason.trim())
              toast(`${pendingLost} marcada como perdida`, reason.trim(), 'warning')
              setPendingLost(null)
            }}
          >
            Marcar como perdida
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4 px-6 py-5">
        <div className="flex flex-wrap gap-2">
          {REASONS.map((r) => (
            <Chip key={r} active={reason === r} onClick={() => setReason(r)}>
              {r}
            </Chip>
          ))}
        </div>
        <TextField label="Outro motivo" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Descreva o motivo" />
      </div>
    </Modal>
  )

  return { move, dialog }
}
