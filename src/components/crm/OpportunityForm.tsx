import { useState, type FormEvent } from 'react'
import { OPPORTUNITY_STAGES, planLabel, stageDefaultProbability } from '../../lib/labels'
import { uid } from '../../lib/utils'
import { nextOpportunityId, planPrice, useStore } from '../../store'
import type { Opportunity, OpportunityStage, PlanId } from '../../types'
import { Button, Modal, SelectField, TextField, toast } from '../ui'

const toDateInput = (iso: string) => iso.slice(0, 10)

export function OpportunityForm({ initial, printShopId, onClose, onCreated }: { initial?: Opportunity; printShopId?: string; onClose: () => void; onCreated?: (o: Opportunity) => void }) {
  const s = useStore()
  const shops = s.printShops.filter((p) => p.status !== 'descartada' || p.id === initial?.printShopId)
  const firstShop = initial?.printShopId ?? printShopId ?? shops[0]?.id ?? ''
  const [form, setForm] = useState({
    printShopId: firstShop,
    planId: (initial?.planId ?? 'profissional') as PlanId,
    units: initial?.units ?? s.printShops.find((p) => p.id === firstShop)?.units ?? 1,
    monthlyValue: initial?.monthlyValue ?? planPrice(s.plans, 'profissional', 1),
    probability: initial?.probability ?? 25,
    ownerId: initial?.ownerId ?? s.printShops.find((p) => p.id === firstShop)?.ownerId ?? s.currentUserId,
    expectedClose: toDateInput(initial?.expectedClose ?? new Date(Date.now() + 30 * 86400000).toISOString()),
    stage: (initial?.stage ?? 'contact') as OpportunityStage,
  })
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }))
  const reprice = (planId: PlanId, units: number) => setForm((f) => ({ ...f, planId, units, monthlyValue: planPrice(s.plans, planId, units) }))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const me = s.reps.find((r) => r.id === s.currentUserId)?.name
    const base = {
      printShopId: form.printShopId,
      planId: form.planId,
      units: Number(form.units),
      monthlyValue: Number(form.monthlyValue),
      probability: Number(form.probability),
      ownerId: form.ownerId,
      expectedClose: new Date(form.expectedClose + 'T12:00:00').toISOString(),
    }
    if (initial) {
      s.upsertOpportunity({ ...initial, ...base, history: [...initial.history, { id: uid('h'), at: new Date().toISOString(), text: 'Dados da oportunidade editados', by: me }] })
      toast(`${initial.id} atualizada`)
    } else {
      const o: Opportunity = {
        ...base,
        id: nextOpportunityId(s.opportunities),
        stage: form.stage,
        history: [{ id: uid('h'), at: new Date().toISOString(), text: 'Oportunidade criada', by: me }],
        createdAt: new Date().toISOString(),
      }
      s.upsertOpportunity(o)
      const shop = s.printShops.find((p) => p.id === o.printShopId)
      if (shop?.status === 'prospect') s.upsertPrintShop({ ...shop, status: 'em_negociacao' })
      toast(`${o.id} criada`, shop?.name)
      onCreated?.(o)
    }
    onClose()
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={initial ? `Editar ${initial.id}` : 'Nova Oportunidade'}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="opp-form" disabled={!form.printShopId}>
            {initial ? 'Salvar' : 'Criar oportunidade'}
          </Button>
        </>
      }
    >
      <form id="opp-form" onSubmit={submit} className="grid grid-cols-1 gap-4 px-6 py-5 sm:grid-cols-2">
        <SelectField
          className="sm:col-span-2"
          label="Gráfica"
          value={form.printShopId}
          onChange={(e) => {
            const shop = s.printShops.find((p) => p.id === e.target.value)
            setForm((f) => ({ ...f, printShopId: e.target.value, ownerId: shop?.ownerId ?? f.ownerId }))
            if (shop) reprice(shop.units >= 3 ? 'rede' : form.planId, shop.units)
          }}
          options={shops.map((p) => ({ value: p.id, label: `${p.name} — ${p.city}` }))}
        />
        <SelectField label="Plano" value={form.planId} onChange={(e) => reprice(e.target.value as PlanId, form.units)} options={s.plans.map((p) => ({ value: p.id, label: planLabel[p.id] }))} />
        <TextField label="Unidades" type="number" min={1} value={form.units} onChange={(e) => reprice(form.planId, Number(e.target.value) || 1)} />
        <TextField label="Valor (R$/mês)" type="number" min={0} value={form.monthlyValue} onChange={(e) => set('monthlyValue', Number(e.target.value))} hint="Calculado pelo plano; pode ajustar." />
        <TextField label="Probabilidade (%)" type="number" min={0} max={100} value={form.probability} onChange={(e) => set('probability', Number(e.target.value))} />
        <SelectField label="Responsável" value={form.ownerId} onChange={(e) => set('ownerId', e.target.value)} options={s.reps.filter((r) => r.team === 'comercial').map((r) => ({ value: r.id, label: r.name }))} />
        <TextField label="Previsão de fechamento" type="date" value={form.expectedClose} onChange={(e) => set('expectedClose', e.target.value)} />
        {!initial && (
          <SelectField
            label="Etapa inicial"
            value={form.stage}
            onChange={(e) => {
              const st = e.target.value as OpportunityStage
              setForm((f) => ({ ...f, stage: st, probability: stageDefaultProbability[st] }))
            }}
            options={OPPORTUNITY_STAGES.filter((x) => x.id !== 'won' && x.id !== 'lost').map((x) => ({ value: x.id, label: x.label }))}
          />
        )}
      </form>
    </Modal>
  )
}
