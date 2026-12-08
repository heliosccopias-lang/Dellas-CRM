import { OpportunityForm, OpportunityModal } from '../components/crm'
import { PrintShop360Modal } from '../features/print-shops/PrintShop360Modal'
import { PrintShopForm } from '../features/print-shops/PrintShopForm'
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
    case 'print-shop':
      return <PrintShop360Modal key={modal.id} id={modal.id} onClose={close} />
    case 'new-print-shop':
      return <PrintShopForm onClose={close} />
    default:
      return null
  }
}
