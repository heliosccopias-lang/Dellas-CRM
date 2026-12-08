import { OpportunityForm, OpportunityModal } from '../components/crm'
import { useUi } from '../store/ui'

/** Modais abertos de qualquer lugar (menu "+ CRIAR", busca global, cards). */
export function GlobalModals() {
  const modal = useUi((s) => s.modal)
  const close = useUi((s) => s.close)
  if (!modal) return null
  switch (modal.kind) {
    case 'opportunity':
      return <OpportunityModal key={modal.id} id={modal.id} initialTab={modal.tab} onClose={close} />
    case 'new-opportunity':
      return <OpportunityForm printShopId={modal.printShopId} onClose={close} />
    default:
      return null
  }
}
