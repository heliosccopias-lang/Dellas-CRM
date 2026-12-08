import { CheckCircle2, Info, TriangleAlert, X } from 'lucide-react'
import { create } from 'zustand'
import { cn, uid } from '../../lib/utils'

type ToastTone = 'success' | 'info' | 'warning'
interface ToastItem {
  id: string
  title: string
  description?: string
  tone: ToastTone
}

interface ToastState {
  items: ToastItem[]
  push: (t: Omit<ToastItem, 'id' | 'tone'> & { tone?: ToastTone }) => void
  dismiss: (id: string) => void
}

export const useToast = create<ToastState>((set, get) => ({
  items: [],
  push: (t) => {
    const id = uid('t')
    set({ items: [...get().items, { tone: 'success', ...t, id }] })
    setTimeout(() => get().dismiss(id), 5000)
  },
  dismiss: (id) => set({ items: get().items.filter((i) => i.id !== id) }),
}))

export const toast = (title: string, description?: string, tone: ToastTone = 'success') =>
  useToast.getState().push({ title, description, tone })

const icons = { success: CheckCircle2, info: Info, warning: TriangleAlert }

export function Toaster() {
  const { items, dismiss } = useToast()
  return (
    <div className="pointer-events-none fixed right-4 bottom-4 z-[60] flex w-[min(380px,calc(100vw-2rem))] flex-col gap-2" aria-live="polite">
      {items.map((t) => {
        const Icon = icons[t.tone]
        return (
          <div key={t.id} className="animate-in pointer-events-auto flex items-start gap-3 rounded-[18px] bg-dark-950 p-4 text-white shadow-[var(--shadow-pop)]">
            <Icon size={18} className={cn('mt-0.5 shrink-0', t.tone === 'warning' ? 'text-warning' : 'text-brand')} aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{t.title}</p>
              {t.description && <p className="mt-0.5 text-xs text-white/70">{t.description}</p>}
            </div>
            <button type="button" aria-label="Fechar aviso" onClick={() => dismiss(t.id)} className="rounded-full p-1 text-white/60 hover:text-white">
              <X size={14} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
