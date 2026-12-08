import { Bell, Menu, PanelLeft, Search } from 'lucide-react'
import { useStore } from '../../store'
import { useUi } from '../../store/ui'
import { IconButton } from '../ui'
import { CreateMenu } from './CreateMenu'
import { TenantSwitcher } from './TenantSwitcher'
import { UserMenu } from './UserMenu'

export function Topbar() {
  const toggle = useStore((s) => s.toggleSidebar)
  const setMobileNav = useUi((s) => s.setMobileNav)
  const setPalette = useUi((s) => s.setPalette)
  const hasAlerts = useStore((s) => s.tickets.some((t) => t.status !== 'resolved'))
  return (
    <header className="sticky top-0 z-30 flex h-[72px] items-center gap-2 border-b border-line bg-surface-solid/95 px-3 backdrop-blur sm:gap-3 sm:px-6">
      <IconButton label="Abrir menu" className="lg:hidden" onClick={() => setMobileNav(true)}>
        <Menu size={18} />
      </IconButton>
      <span className="hidden lg:contents">
        <IconButton label="Abrir/fechar menu lateral" onClick={toggle}>
          <PanelLeft size={18} />
        </IconButton>
      </span>
      <button
        type="button"
        onClick={() => setPalette(true)}
        className="flex h-10 min-w-0 flex-1 items-center gap-2.5 rounded-full border border-line bg-surface-muted px-4 text-left text-sm text-muted hover:border-brand-300 md:max-w-md"
        aria-label="Busca global (Ctrl+K)"
      >
        <Search size={16} className="shrink-0" aria-hidden />
        <span className="truncate">Buscar gráfica, CNPJ, cidade, bairro ou proposta…</span>
        <kbd className="ml-auto hidden rounded-full border border-line bg-white px-2 py-px text-[11px] md:inline">Ctrl K</kbd>
      </button>
      <CreateMenu />
      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        <TenantSwitcher />
        <span className="hidden sm:contents">
          <IconButton label="Notificações">
            <Bell size={18} />
            {hasAlerts && <span className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-brand ring-2 ring-white" aria-hidden />}
          </IconButton>
        </span>
        <UserMenu />
      </div>
    </header>
  )
}
