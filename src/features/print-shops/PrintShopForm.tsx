import { useState, type FormEvent } from 'react'
import { Button, Modal, SelectField, TextField, toast } from '../../components/ui'
import { CITIES, options, originLabel, printShopStatusLabel, printShopTypeLabel } from '../../lib/labels'
import { uid } from '../../lib/utils'
import { useStore } from '../../store'
import type { LeadOrigin, PrintShop, PrintShopStatus, PrintShopType } from '../../types'

export function PrintShopForm({ initial, onClose, onSaved }: { initial?: PrintShop; onClose: () => void; onSaved?: (p: PrintShop) => void }) {
  const s = useStore()
  const [f, setF] = useState({
    name: initial?.name ?? '',
    cnpj: initial?.cnpj ?? '',
    type: (initial?.type ?? 'grafica_rapida') as PrintShopType,
    units: initial?.units ?? 1,
    city: initial?.city ?? 'São Caetano do Sul',
    neighborhood: initial?.neighborhood ?? '',
    address: initial?.address ?? '',
    website: initial?.website ?? '',
    instagram: initial?.instagram ?? '',
    origin: (initial?.origin ?? 'google_maps') as LeadOrigin,
    status: (initial?.status ?? 'prospect') as PrintShopStatus,
    ownerId: initial?.ownerId ?? s.currentUserId,
    contactName: initial?.mainContact.name ?? '',
    contactRole: initial?.mainContact.role ?? 'Dono',
    phone: initial?.mainContact.phone ?? '',
    email: initial?.mainContact.email ?? '',
  })
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const p: PrintShop = {
      ...(initial ?? { id: uid('ps'), state: 'SP', createdAt: new Date().toISOString() }),
      name: f.name.trim(),
      cnpj: f.cnpj.trim(),
      type: f.type,
      units: Number(f.units) || 1,
      city: f.city,
      neighborhood: f.neighborhood.trim(),
      address: f.address.trim(),
      website: f.website.trim() || undefined,
      instagram: f.instagram.trim() || undefined,
      origin: f.origin,
      status: f.status,
      ownerId: f.ownerId,
      state: 'SP',
      mainContact: { name: f.contactName.trim() || 'Dono ou gerente — a identificar', role: f.contactRole, phone: f.phone.trim(), whatsapp: f.phone.trim(), email: f.email.trim() },
    } as PrintShop
    s.upsertPrintShop(p)
    toast(initial ? 'Gráfica atualizada' : 'Gráfica cadastrada', p.name)
    onSaved?.(p)
    onClose()
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={initial ? `Editar ${initial.name}` : 'Nova Gráfica'}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="shop-form" disabled={!f.name.trim()}>
            {initial ? 'Salvar' : 'Cadastrar gráfica'}
          </Button>
        </>
      }
    >
      <form id="shop-form" onSubmit={submit} className="grid grid-cols-1 gap-4 px-6 py-5 sm:grid-cols-2">
        <TextField className="sm:col-span-2" label="Nome da gráfica" required value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="Ex.: Gráfica Exemplo" />
        <TextField label="CNPJ" value={f.cnpj} onChange={(e) => set('cnpj', e.target.value)} placeholder="00.000.000/0001-00" />
        <SelectField label="Tipo de gráfica" value={f.type} onChange={(e) => set('type', e.target.value as PrintShopType)} options={options(printShopTypeLabel)} />
        <TextField label="Nº de unidades" type="number" min={1} value={f.units} onChange={(e) => set('units', Number(e.target.value))} />
        <SelectField label="Cidade" value={f.city} onChange={(e) => set('city', e.target.value)} options={CITIES.map((c) => ({ value: c, label: c }))} />
        <TextField label="Bairro" value={f.neighborhood} onChange={(e) => set('neighborhood', e.target.value)} />
        <TextField label="Endereço" value={f.address} onChange={(e) => set('address', e.target.value)} />
        <TextField label="Site" value={f.website} onChange={(e) => set('website', e.target.value)} />
        <TextField label="Instagram" value={f.instagram} onChange={(e) => set('instagram', e.target.value)} placeholder="@" />
        <SelectField label="Origem" value={f.origin} onChange={(e) => set('origin', e.target.value as LeadOrigin)} options={options(originLabel)} />
        <SelectField label="Status" value={f.status} onChange={(e) => set('status', e.target.value as PrintShopStatus)} options={options(printShopStatusLabel)} />
        <SelectField label="Consultor" value={f.ownerId} onChange={(e) => set('ownerId', e.target.value)} options={s.reps.filter((r) => r.team === 'comercial').map((r) => ({ value: r.id, label: r.name }))} />
        <p className="pt-2 text-[11px] font-bold tracking-[0.08em] text-ink uppercase sm:col-span-2">Contato principal</p>
        <TextField label="Nome" value={f.contactName} onChange={(e) => set('contactName', e.target.value)} placeholder="Dono ou gerente — a identificar" />
        <SelectField label="Cargo" value={f.contactRole} onChange={(e) => set('contactRole', e.target.value)} options={['Dono', 'Dona', 'Gerente da unidade', 'Sócio', 'Outro'].map((x) => ({ value: x, label: x }))} />
        <TextField label="Telefone / WhatsApp" value={f.phone} onChange={(e) => set('phone', e.target.value)} placeholder="(11) 00000-0000" />
        <TextField label="E-mail" type="email" value={f.email} onChange={(e) => set('email', e.target.value)} />
      </form>
    </Modal>
  )
}
