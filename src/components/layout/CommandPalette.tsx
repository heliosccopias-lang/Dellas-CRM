import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Building2, CornerDownLeft, KanbanSquare, Search } from 'lucide-react'
import { NAV } from '../../app/nav'
import { cn } from '../../lib/utils'
import { stageLabel } from '../../lib/labels'
import { useStore } from '../../store'
import { useUi } from '../../store/ui'

interface Result {
  id: string
  label: string
  hint: string
  icon: typeof Search
  run: () => void
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

export function CommandPalette() {
  const open = useUi((s) => s.paletteOpen)
  const setOpen = useUi((s) => s.setPalette)
  const openModal = useUi((s) => s.open)
  const shops = useStore((s) => s.printShops)
  const opps = useStore((s) => s.opportunities)
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [idx, setIdx] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen(!useUi.getState().paletteOpen)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [setOpen])

  useEffect(() => {
    if (open) {
      setQ('')
      setIdx(0)
      setTimeout(() => inputRef.current?.focus(), 20)
    }
  }, [open])

  const results = useMemo<Result[]>(() => {
    const n = norm(q.trim())
    const pages: Result[] = NAV.flatMap((s) => s.items).map((i) => ({ id: 'p' + i.id, label: i.label, hint: 'Página', icon: i.icon, run: () => navigate(i.path) }))
    if (!n) return pages.slice(0, 7)
    const shopRes: Result[] = shops
      .filter((p) => norm(`${p.name} ${p.cnpj} ${p.city} ${p.neighborhood} ${p.mainContact.name}`).includes(n))
      .slice(0, 6)
      .map((p) => ({ id: p.id, label: p.name, hint: `${p.neighborhood} · ${p.city}`, icon: Building2, run: () => openModal({ kind: 'print-shop', id: p.id }) }))
    const oppRes: Result[] = opps
      .filter((o) => {
        const shop = shops.find((p) => p.id === o.printShopId)
        return norm(`${o.id} ${shop?.name ?? ''} proposta`).includes(n)
      })
      .slice(0, 6)
      .map((o) => ({
        id: o.id,
        label: `${o.id} · ${shops.find((p) => p.id === o.printShopId)?.name ?? ''}`,
        hint: stageLabel[o.stage],
        icon: KanbanSquare,
        run: () => openModal({ kind: 'opportunity', id: o.id }),
      }))
    return [...shopRes, ...oppRes, ...pages.filter((p) => norm(p.label).includes(n))]
  }, [q, shops, opps, navigate, openModal])

  if (!open) return null
  const choose = (r?: Result) => {
    if (!r) return
    setOpen(false)
    r.run()
  }
  return (
    <div className="fixed inset-0 z-[55] flex items-start justify-center p-4 pt-[12vh]">
      <div className="absolute inset-0 bg-dark-950/45 backdrop-blur-sm" onClick={() => setOpen(false)} aria-hidden />
      <div role="dialog" aria-modal="true" aria-label="Busca global" className="animate-in relative w-full max-w-xl overflow-hidden rounded-[24px] bg-surface-solid shadow-[var(--shadow-pop)]">
        <div className="flex items-center gap-3 border-b border-line px-5">
          <Search size={18} className="text-muted" aria-hidden />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              setIdx(0)
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                setIdx((i) => Math.min(results.length - 1, i + 1))
              } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                setIdx((i) => Math.max(0, i - 1))
              } else if (e.key === 'Enter') choose(results[idx])
              else if (e.key === 'Escape') setOpen(false)
            }}
            placeholder="Buscar gráfica, CNPJ, cidade, bairro ou proposta…"
            aria-label="Buscar"
            className="h-14 flex-1 bg-transparent text-[15px] text-ink placeholder:text-muted focus:outline-none"
          />
          <kbd className="rounded-full border border-line px-2 py-0.5 text-[11px] text-muted">Esc</kbd>
        </div>
        <ul className="scroll-thin max-h-[50vh] overflow-y-auto p-2" role="listbox" aria-label="Resultados">
          {results.length === 0 && <li className="px-4 py-6 text-center text-sm text-muted">Nada encontrado para “{q}”.</li>}
          {results.map((r, i) => (
            <li key={r.id} role="option" aria-selected={i === idx}>
              <button
                type="button"
                onMouseEnter={() => setIdx(i)}
                onClick={() => choose(r)}
                className={cn('flex w-full items-center gap-3 rounded-full px-3 py-2.5 text-left', i === idx ? 'bg-brand-50' : '')}
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-surface-muted text-body">
                  <r.icon size={15} aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-ink">{r.label}</span>
                  <span className="block truncate text-xs text-muted">{r.hint}</span>
                </span>
                {i === idx && <CornerDownLeft size={14} className="text-muted" aria-hidden />}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
