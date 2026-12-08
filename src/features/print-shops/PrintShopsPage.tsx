import { useMemo, useState } from 'react'
import { FolderOpen, Plus, Star } from 'lucide-react'
import { PageHeader } from '../../components/layout'
import { Avatar, Badge, Button, Card, EmptyState, FilterBar, FilterSelect, SearchInput, Table, type Column } from '../../components/ui'
import { CITIES, options, originLabel, printShopStatusLabel, printShopTypeLabel } from '../../lib/labels'
import { useStore } from '../../store'
import { useUi } from '../../store/ui'
import type { PrintShop } from '../../types'

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
const statusTone = { prospect: 'outline', em_negociacao: 'soft', cliente: 'dark', descartada: 'danger' } as const

export function PrintShopsPage() {
  const s = useStore()
  const open = useUi((x) => x.open)
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [origin, setOrigin] = useState('')
  const [type, setType] = useState('')
  const [city, setCity] = useState('')
  const [owner, setOwner] = useState('')

  const rows = useMemo(() => {
    const n = norm(q.trim())
    return s.printShops
      .filter((p) => (!status || p.status === status) && (!origin || p.origin === origin) && (!type || p.type === type) && (!city || p.city === city) && (!owner || p.ownerId === owner))
      .filter((p) => !n || norm(`${p.name} ${p.cnpj} ${p.mainContact.name} ${p.city} ${p.neighborhood}`).includes(n))
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [s.printShops, q, status, origin, type, city, owner])

  const columns: Column<PrintShop>[] = [
    {
      key: 'cliente',
      header: 'Cliente',
      render: (p) => (
        <div>
          <p className="font-semibold text-ink">{p.name}</p>
          <p className="text-xs text-muted">
            {p.cnpj} · {printShopTypeLabel[p.type]}
            {p.units > 1 ? ` · ${p.units} unidades` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'contato',
      header: 'Contato principal',
      render: (p) => (
        <div className="text-xs">
          <p className="text-sm font-semibold text-ink">{p.mainContact.name}</p>
          <p className="font-semibold text-brand-ink">{p.mainContact.role}</p>
          <p className="text-muted">
            {p.mainContact.phone} · {p.mainContact.email}
          </p>
        </div>
      ),
    },
    {
      key: 'local',
      header: 'Local / Origem',
      render: (p) => (
        <div className="flex flex-col items-start gap-1">
          <span className="text-sm text-ink">
            {p.neighborhood} · {p.city}
          </span>
          <span className="flex items-center gap-1.5">
            <Badge tone={p.origin === 'google_maps' ? 'soft' : 'muted'}>{originLabel[p.origin]}</Badge>
            {p.googleRating && (
              <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-ink">
                <Star size={12} className="fill-brand text-brand" aria-hidden /> {p.googleRating.toLocaleString('pt-BR')}
              </span>
            )}
          </span>
        </div>
      ),
    },
    {
      key: 'vendedor',
      header: 'Vendedor',
      render: (p) => {
        const r = s.reps.find((x) => x.id === p.ownerId)
        return r ? (
          <span className="flex items-center gap-2">
            <Avatar name={r.name} size={28} />
            <span className="text-xs font-semibold">{r.name.split(' ')[0]}</span>
          </span>
        ) : (
          '—'
        )
      },
    },
    { key: 'status', header: 'Status', render: (p) => <Badge tone={statusTone[p.status]}>{printShopStatusLabel[p.status]}</Badge> },
    {
      key: 'acoes',
      header: <span className="sr-only">Ações</span>,
      render: (p) => (
        <Button size="sm" variant="secondary" onClick={() => open({ kind: 'print-shop', id: p.id })}>
          <FolderOpen size={14} aria-hidden /> Ficha 360º
        </Button>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        badge="Gestão unificada de gráficas"
        title="Gráficas & Contas"
        subtitle="Todas as gráficas da região: prospects do Google Maps, negociações em andamento e clientes do Agenda Fit."
        actions={
          <Button onClick={() => open({ kind: 'new-print-shop' })}>
            <Plus size={16} aria-hidden /> Nova Gráfica
          </Button>
        }
      />
      <Card className="flex flex-col gap-4 p-4 sm:p-5">
        <FilterBar info={`Exibindo ${rows.length} de ${s.printShops.length} gráficas`}>
          <SearchInput value={q} onChange={setQ} placeholder="Buscar gráfica, CNPJ, contato, bairro ou cidade…" className="min-w-[240px]" />
          <FilterSelect label="Status" value={status} onChange={setStatus} options={options(printShopStatusLabel)} />
          <FilterSelect label="Origem" value={origin} onChange={setOrigin} options={options(originLabel)} />
          <FilterSelect label="Tipo" value={type} onChange={setType} options={options(printShopTypeLabel)} />
          <FilterSelect label="Cidade" value={city} onChange={setCity} options={CITIES.map((c) => ({ value: c, label: c }))} />
          <FilterSelect label="Consultor" value={owner} onChange={setOwner} options={s.reps.filter((r) => r.team === 'comercial').map((r) => ({ value: r.id, label: r.name }))} />
        </FilterBar>
        <Table
          columns={columns}
          rows={rows}
          rowKey={(p) => p.id}
          caption="Gráficas"
          empty={<EmptyState title="Nenhuma gráfica encontrada" description="Ajuste os filtros ou cadastre uma nova gráfica." action={<Button size="sm" onClick={() => open({ kind: 'new-print-shop' })}>+ Nova Gráfica</Button>} />}
        />
      </Card>
    </>
  )
}
