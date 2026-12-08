import { useEffect, useRef, useState } from 'react'
import { Headset, KanbanSquare, Plus, Repeat, Sparkles } from 'lucide-react'
import { useUi } from '../../store/ui'
import { Button } from '../ui'

export function CreateMenu() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const openModal = useUi((s) => s.open)
  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])
  const items = [
    { label: 'Nova Oportunidade', icon: KanbanSquare, run: () => openModal({ kind: 'new-opportunity' }) },
    { label: 'Novo Prospect (IA)', icon: Sparkles, run: () => openModal({ kind: 'new-prospect' }) },
    { label: 'Nova Assinatura', icon: Repeat, run: () => openModal({ kind: 'new-subscription' }) },
    { label: 'Abrir Chamado de Suporte', icon: Headset, run: () => openModal({ kind: 'new-ticket' }) },
  ]
  return (
    <div className="relative" ref={ref}>
      <Button onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open} className="px-4 sm:px-5">
        <Plus size={16} aria-hidden /> <span className="hidden sm:inline">CRIAR</span>
      </Button>
      {open && (
        <div role="menu" className="animate-in absolute top-12 left-0 z-40 w-64 rounded-[18px] border border-line bg-surface-solid p-2 shadow-[var(--shadow-pop)]">
          <p className="px-3 pt-1.5 pb-2 text-[10.5px] font-bold tracking-[0.1em] text-muted uppercase">Ações rápidas</p>
          {items.map((i) => (
            <button
              key={i.label}
              role="menuitem"
              type="button"
              onClick={() => {
                setOpen(false)
                i.run()
              }}
              className="flex w-full items-center gap-3 rounded-full px-3 py-2.5 text-left text-sm font-semibold text-ink hover:bg-brand-50 hover:text-brand-ink"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-brand-ink">
                <i.icon size={15} aria-hidden />
              </span>
              {i.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
