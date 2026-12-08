import { Outlet } from 'react-router-dom'
import { CommandPalette, Sidebar, Topbar } from '../components/layout'
import { Toaster } from '../components/ui'
import { cn } from '../lib/utils'
import { useUi } from '../store/ui'
import { GlobalModals } from './GlobalModals'

export function AppLayout() {
  const mobileOpen = useUi((s) => s.mobileNavOpen)
  const setMobile = useUi((s) => s.setMobileNav)
  return (
    <div className="flex min-h-full">
      <a href="#conteudo" className="sr-only z-50 rounded-full bg-white px-4 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Pular para o conteúdo
      </a>
      <div className="sticky top-0 hidden h-screen shrink-0 lg:block">
        <Sidebar />
      </div>
      {/* Drawer abaixo de 1024 px */}
      <div className={cn('fixed inset-0 z-50 lg:hidden', mobileOpen ? '' : 'pointer-events-none')} aria-hidden={!mobileOpen}>
        <div className={cn('absolute inset-0 bg-dark-950/40 transition-opacity', mobileOpen ? 'opacity-100' : 'opacity-0')} onClick={() => setMobile(false)} />
        <div className={cn('absolute inset-y-0 left-0 transition-transform duration-200', mobileOpen ? 'translate-x-0' : '-translate-x-full')}>
          {mobileOpen && <Sidebar mobile />}
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main id="conteudo" className="flex-1 px-3 py-5 sm:px-6 sm:py-6">
          <div className="mx-auto flex max-w-[1500px] flex-col gap-5">
            <Outlet />
          </div>
        </main>
      </div>
      <GlobalModals />
      <CommandPalette />
      <Toaster />
    </div>
  )
}
