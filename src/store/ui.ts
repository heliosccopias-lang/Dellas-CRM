import { create } from 'zustand'

export type GlobalModal =
  | { kind: 'new-opportunity'; printShopId?: string }
  | { kind: 'new-prospect' }
  | { kind: 'new-subscription'; printShopId?: string }
  | { kind: 'new-ticket'; subscriptionId?: string }
  | { kind: 'new-print-shop' }
  | { kind: 'opportunity'; id: string; tab?: 'resumo' | 'dossie' | 'proposta' | 'historico' }
  | { kind: 'print-shop'; id: string }
  | { kind: 'dossier'; id: string; schedule?: boolean }

interface UiState {
  modal: GlobalModal | null
  /** Pilha simples: abrir um modal de dentro de outro volta ao anterior ao fechar */
  stack: GlobalModal[]
  mobileNavOpen: boolean
  paletteOpen: boolean
  open: (m: GlobalModal) => void
  close: () => void
  setMobileNav: (v: boolean) => void
  setPalette: (v: boolean) => void
}

export const useUi = create<UiState>((set, get) => ({
  modal: null,
  stack: [],
  mobileNavOpen: false,
  paletteOpen: false,
  open: (m) => {
    const cur = get().modal
    set({ modal: m, stack: cur ? [...get().stack, cur] : get().stack, paletteOpen: false })
  },
  close: () => {
    const stack = [...get().stack]
    const prev = stack.pop() ?? null
    set({ modal: prev, stack })
  },
  setMobileNav: (v) => set({ mobileNavOpen: v }),
  setPalette: (v) => set({ paletteOpen: v }),
}))
