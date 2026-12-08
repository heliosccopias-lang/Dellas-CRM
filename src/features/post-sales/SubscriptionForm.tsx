import { useState, type FormEvent } from 'react'
import { Button, Modal, SelectField, TextField, toast } from '../../components/ui'
import { options, planLabel, subscriptionStatusLabel } from '../../lib/labels'
import { planPrice, useStore } from '../../store'
import type { PlanId, Subscription, SubscriptionStatus } from '../../types'

const d10 = (iso: string) => iso.slice(0, 10)

export function SubscriptionForm({ initial, printShopId, onClose }: { initial?: Subscription; printShopId?: string; onClose: () => void }) {
  const s = useStore()
  const shops = s.printShops.filter((p) => p.status !== 'descartada' || p.id === initial?.printShopId)
  const shopId = initial?.printShopId ?? printShopId ?? shops[0]?.id ?? ''
  const shop = s.printShops.find((p) => p.id === shopId)
  const start = new Date()
  const end = new Date(start)
  end.setFullYear(end.getFullYear() + 1)
  const [f, setF] = useState({
    printShopId: shopId,
    planId: (initial?.planId ?? (shop && shop.units >= 3 ? 'rede' : 'profissional')) as PlanId,
    units: initial?.units ?? shop?.units ?? 1,
    monthlyValue: initial?.monthlyValue ?? planPrice(s.plans, shop && shop.units >= 3 ? 'rede' : 'profissional', shop?.units ?? 1),
    startDate: d10(initial?.startDate ?? start.toISOString()),
    commitmentEndDate: d10(initial?.commitmentEndDate ?? end.toISOString()),
    status: (initial?.status ?? 'onboarding') as SubscriptionStatus,
  })
  const reprice = (planId: PlanId, units: number) => setF((x) => ({ ...x, planId, units, monthlyValue: planPrice(s.plans, planId, units) }))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const year = new Date().getFullYear()
    const max = s.subscriptions.reduce((m, x) => Math.max(m, Number(x.id.split('-').pop()) || 0), 0)
    const sub: Subscription = {
      id: initial?.id ?? `ASS-${year}-${String(max + 1).padStart(3, '0')}`,
      printShopId: f.printShopId,
      planId: f.planId,
      units: Number(f.units),
      monthlyValue: Number(f.monthlyValue),
      startDate: new Date(f.startDate + 'T12:00:00').toISOString(),
      commitmentEndDate: new Date(f.commitmentEndDate + 'T12:00:00').toISOString(),
      status: f.status,
    }
    s.upsertSubscription(sub)
    const sh = s.printShops.find((p) => p.id === sub.printShopId)
    if (sh && sh.status !== 'cliente') s.upsertPrintShop({ ...sh, status: 'cliente' })
    toast(initial ? `${sub.id} atualizada` : `Assinatura ${sub.id} criada`, sh?.name)
    onClose()
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={initial ? `Editar ${initial.id}` : 'Nova Assinatura'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="sub-form" disabled={!f.printShopId}>
            {initial ? 'Salvar' : 'Criar assinatura'}
          </Button>
        </>
      }
    >
      <form id="sub-form" onSubmit={submit} className="grid grid-cols-1 gap-4 px-6 py-5 sm:grid-cols-2">
        <SelectField
          className="sm:col-span-2"
          label="Gráfica"
          value={f.printShopId}
          onChange={(e) => {
            const sh = s.printShops.find((p) => p.id === e.target.value)
            setF((x) => ({ ...x, printShopId: e.target.value }))
            if (sh) reprice(sh.units >= 3 ? 'rede' : f.planId, sh.units)
          }}
          options={shops.map((p) => ({ value: p.id, label: `${p.name} — ${p.city}` }))}
        />
        <SelectField label="Plano" value={f.planId} onChange={(e) => reprice(e.target.value as PlanId, f.units)} options={s.plans.map((p) => ({ value: p.id, label: planLabel[p.id] }))} />
        <TextField label="Unidades" type="number" min={1} value={f.units} onChange={(e) => reprice(f.planId, Number(e.target.value) || 1)} />
        <TextField label="Valor mensal (R$)" type="number" min={0} value={f.monthlyValue} onChange={(e) => setF({ ...f, monthlyValue: Number(e.target.value) })} />
        <SelectField label="Status" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as SubscriptionStatus })} options={options(subscriptionStatusLabel)} />
        <TextField label="Início" type="date" value={f.startDate} onChange={(e) => setF({ ...f, startDate: e.target.value })} />
        <TextField label="Fim da fidelidade" type="date" value={f.commitmentEndDate} onChange={(e) => setF({ ...f, commitmentEndDate: e.target.value })} />
      </form>
    </Modal>
  )
}
