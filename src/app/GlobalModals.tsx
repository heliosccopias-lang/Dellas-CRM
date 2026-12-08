import { useUi } from '../store/ui'

/** Modais abertos de qualquer lugar (menu "+ CRIAR", busca global, cards). Preenchido nas próximas etapas. */
export function GlobalModals() {
  const modal = useUi((s) => s.modal)
  if (!modal) return null
  return null
}
