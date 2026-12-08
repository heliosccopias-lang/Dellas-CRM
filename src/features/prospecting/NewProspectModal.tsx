import { useState } from 'react'
import { Sparkles } from 'lucide-react'
import { DossierView } from '../../components/crm'
import { Badge, Button, Chip, Modal, SelectField, Skeleton, TextField, toast } from '../../components/ui'
import { CITIES, options, printShopTypeLabel } from '../../lib/labels'
import { uid } from '../../lib/utils'
import { generateDossierFor } from '../../services/ai'
import { useStore } from '../../store'
import { useUi } from '../../store/ui'
import type { PrintShop, PrintShopType, ProspectDossier } from '../../types'

export function NewProspectModal({ onClose }: { onClose: () => void }) {
  const s = useStore()
  const openModal = useUi((x) => x.open)
  const candidates = s.printShops.filter((p) => p.status !== 'cliente' && p.status !== 'descartada' && !s.dossiers.some((d) => d.printShopId === p.id))
  const [mode, setMode] = useState<'nova' | 'existente'>(candidates.length ? 'existente' : 'nova')
  const [existingId, setExistingId] = useState(candidates[0]?.id ?? '')
  const [f, setF] = useState({ name: '', type: 'grafica_rapida' as PrintShopType, units: 1, city: 'São Caetano do Sul', neighborhood: '', phone: '', rating: '' })
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<{ dossier: ProspectDossier; shop: PrintShop } | null>(null)

  const generate = async () => {
    let shop: PrintShop
    if (mode === 'existente') shop = s.printShops.find((p) => p.id === existingId)!
    else {
      shop = {
        id: uid('ps'),
        name: f.name.trim(),
        cnpj: '',
        type: f.type,
        units: Number(f.units) || 1,
        city: f.city,
        neighborhood: f.neighborhood.trim() || 'Centro',
        state: 'SP',
        address: '',
        googleRating: f.rating ? Number(f.rating.replace(',', '.')) : undefined,
        origin: 'google_maps',
        ownerId: s.currentUserId,
        status: 'prospect',
        createdAt: new Date().toISOString(),
        mainContact: { name: 'Dono ou gerente — a identificar', role: 'Dono', phone: f.phone.trim(), email: '' },
      }
    }
    setLoading(true)
    const draft = await generateDossierFor(shop)
    setLoading(false)
    setResult({ shop, dossier: { ...draft, id: uid('d'), stage: 'dossier_ready', createdAt: new Date().toISOString() } })
  }

  const save = () => {
    if (!result) return
    if (!s.printShops.some((p) => p.id === result.shop.id)) s.upsertPrintShop(result.shop)
    s.upsertDossier(result.dossier)
    toast('Dossiê IA salvo no pipeline', result.shop.name)
    onClose()
    openModal({ kind: 'dossier', id: result.dossier.id })
  }

  const canGenerate = mode === 'existente' ? !!existingId : f.name.trim().length > 2

  return (
    <Modal
      open
      onClose={onClose}
      title="Novo Prospect (IA)"
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          {result ? (
            <Button onClick={save}>Salvar no pipeline de prospecção</Button>
          ) : (
            <Button onClick={generate} disabled={!canGenerate || loading}>
              <Sparkles size={15} aria-hidden /> {loading ? 'Gerando dossiê…' : 'Gerar Dossiê IA'}
            </Button>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-5 p-6">
        {!result && !loading && (
          <>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Origem do prospect">
              <Chip active={mode === 'existente'} onClick={() => setMode('existente')} disabled={!candidates.length}>
                Gráfica já cadastrada ({candidates.length})
              </Chip>
              <Chip active={mode === 'nova'} onClick={() => setMode('nova')}>
                Nova gráfica (ex.: achada no Google Maps)
              </Chip>
            </div>
            {mode === 'existente' ? (
              <SelectField label="Gráfica" value={existingId} onChange={(e) => setExistingId(e.target.value)} options={candidates.map((p) => ({ value: p.id, label: `${p.name} — ${p.city}` }))} />
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <TextField className="sm:col-span-2" label="Nome da gráfica" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Como aparece no Google Maps" />
                <SelectField label="Tipo" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as PrintShopType })} options={options(printShopTypeLabel)} />
                <TextField label="Unidades" type="number" min={1} value={f.units} onChange={(e) => setF({ ...f, units: Number(e.target.value) })} />
                <SelectField label="Cidade" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} options={CITIES.map((c) => ({ value: c, label: c }))} />
                <TextField label="Bairro" value={f.neighborhood} onChange={(e) => setF({ ...f, neighborhood: e.target.value })} />
                <TextField label="Telefone público" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
                <TextField label="Nota no Google" value={f.rating} onChange={(e) => setF({ ...f, rating: e.target.value })} placeholder="Ex.: 4,6" />
              </div>
            )}
            <p className="text-xs text-muted">O contato fica como “Dono ou gerente — a identificar” até a primeira ligação: não inventamos nomes de pessoas.</p>
          </>
        )}
        {loading && (
          <div className="flex flex-col gap-3" aria-busy>
            <p className="flex items-center gap-2 text-sm font-semibold text-brand-ink">
              <Sparkles size={15} className="animate-pulse" aria-hidden /> Gerando dossiê…
            </p>
            <Skeleton className="h-24" />
            <Skeleton className="h-28" />
            <Skeleton className="h-20" />
          </div>
        )}
        {result && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="dark">
                <Sparkles size={11} aria-hidden /> DOSSIÊ IA
              </Badge>
              <Badge tone="soft">{result.dossier.icpScore}% ICP Match</Badge>
              <span className="font-semibold text-ink">{result.shop.name}</span>
            </div>
            <DossierView dossier={result.dossier} shop={result.shop} />
          </div>
        )}
      </div>
    </Modal>
  )
}
