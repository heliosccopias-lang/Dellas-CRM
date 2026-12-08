import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { ChevronDown, ChevronLeft, ChevronRight, LogOut, Search, X } from 'lucide-react'
import logoMark from '../../assets/logo-mark.png'
import { NAV, type NavItem, type NavSection } from '../../app/nav'
import { cn } from '../../lib/utils'
import { SYSTEM_NAME } from '../../lib/labels'
import { useStore } from '../../store'
import { useUi } from '../../store/ui'
import { Avatar, IconButton } from '../ui'

export function SidebarItem({ item, collapsed, onNavigate }: { item: NavItem; collapsed: boolean; onNavigate?: () => void }) {
  const Icon = item.icon
  return (
    <NavLink
      to={item.path}
      end={item.path === '/'}
      onClick={onNavigate}
      title={collapsed ? item.label : undefined}
      className={({ isActive }) =>
        cn(
          'group relative flex h-10 items-center gap-3 rounded-full text-sm font-semibold transition duration-150',
          collapsed ? 'justify-center px-0' : 'px-3.5',
          isActive ? 'bg-brand-50 text-brand-ink' : 'text-body hover:bg-surface-muted hover:text-ink',
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && <span className="absolute top-2 bottom-2 -left-3 w-[3px] rounded-full bg-brand" aria-hidden />}
          <Icon size={18} className={cn('shrink-0', isActive ? 'text-brand-ink' : 'text-muted group-hover:text-ink')} aria-hidden />
          {!collapsed && <span className="truncate">{item.label}</span>}
          {!collapsed && item.badge && (
            <span className="ml-auto rounded-full bg-dark-950 px-2 py-px text-[10px] font-bold tracking-wide text-white">{item.badge}</span>
          )}
          {collapsed && (
            <span className="pointer-events-none absolute left-full z-50 ml-3 hidden rounded-full bg-dark-950 px-3 py-1 text-xs whitespace-nowrap text-white group-hover:block group-focus-visible:block">
              {item.label}
            </span>
          )}
        </>
      )}
    </NavLink>
  )
}

export function SidebarSection({ section, collapsed, filter, onNavigate }: { section: NavSection; collapsed: boolean; filter: string; onNavigate?: () => void }) {
  const [open, setOpen] = useState(true)
  const items = section.items.filter((i) => i.label.toLowerCase().includes(filter.toLowerCase()))
  if (!items.length) return null
  const expanded = open || !!filter
  return (
    <div className="flex flex-col gap-0.5">
      {!collapsed && (
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={expanded}
          className="flex items-center justify-between px-3.5 pt-3 pb-1.5 text-[10.5px] font-bold tracking-[0.1em] text-muted uppercase hover:text-ink"
        >
          {section.title}
          <ChevronDown size={14} className={cn('transition-transform', !expanded && '-rotate-90')} aria-hidden />
        </button>
      )}
      {collapsed && <div className="mx-auto my-2 h-px w-6 bg-line" aria-hidden />}
      {expanded && items.map((i) => <SidebarItem key={i.id} item={i} collapsed={collapsed} onNavigate={onNavigate} />)}
    </div>
  )
}

export function Sidebar({ mobile }: { mobile?: boolean }) {
  const collapsedPref = useStore((s) => s.sidebarCollapsed)
  const toggle = useStore((s) => s.toggleSidebar)
  const logout = useStore((s) => s.logout)
  const user = useStore((s) => s.reps.find((r) => r.id === s.currentUserId))
  const setMobileNav = useUi((s) => s.setMobileNav)
  const [filter, setFilter] = useState('')
  const collapsed = mobile ? false : collapsedPref
  const onNavigate = mobile ? () => setMobileNav(false) : undefined

  return (
    <aside
      className={cn(
        'flex h-full flex-col border-r border-line bg-surface-solid transition-[width] duration-200',
        collapsed ? 'w-[84px]' : 'w-64',
      )}
      aria-label="Menu principal"
    >
      <div className={cn('flex h-[72px] items-center gap-2.5 border-b border-line px-4', collapsed && 'justify-center px-2')}>
        <img src={logoMark} alt="" className="h-8 w-auto" />
        {!collapsed && (
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-[15px] font-bold tracking-[-0.01em] text-ink">{SYSTEM_NAME}</p>
            <p className="truncate text-[11px] text-muted">Prospecção de gráficas</p>
          </div>
        )}
        {mobile ? (
          <IconButton label="Fechar menu" size="sm" onClick={() => setMobileNav(false)}>
            <X size={16} />
          </IconButton>
        ) : (
          !collapsed && (
            <IconButton label="Recolher menu" size="sm" onClick={toggle}>
              <ChevronLeft size={16} />
            </IconButton>
          )
        )}
      </div>
      {collapsed && (
        <div className="flex justify-center pt-3">
          <IconButton label="Expandir menu" size="sm" onClick={toggle}>
            <ChevronRight size={16} />
          </IconButton>
        </div>
      )}

      {!collapsed && (
        <div className="px-4 pt-4">
          <label className="relative flex items-center">
            <span className="sr-only">Buscar no menu</span>
            <Search size={15} className="pointer-events-none absolute left-3.5 text-muted" aria-hidden />
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Buscar no menu…"
              className="h-10 w-full rounded-full border border-line bg-surface-muted pr-3 pl-9 text-sm text-ink placeholder:text-muted focus:border-brand-300 focus:bg-white focus:outline-none"
            />
          </label>
        </div>
      )}

      <nav className="scroll-thin flex-1 overflow-y-auto px-4 pb-4" aria-label="Navegação">
        {NAV.map((s) => (
          <SidebarSection key={s.id} section={s} collapsed={collapsed} filter={filter} onNavigate={onNavigate} />
        ))}
      </nav>

      <div className="border-t border-line p-4">
        {!collapsed && <p className="mb-3 px-1 text-[11px] leading-snug text-muted">Agenda Fit · Agendamento & Cobrança para gráficas</p>}
        {user && (
          <div className={cn('flex items-center gap-2.5 rounded-[18px] bg-surface-muted p-2.5', collapsed && 'flex-col p-2')}>
            <Avatar name={user.name} size={36} />
            {!collapsed && (
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
                <p className="truncate text-[11px] font-semibold text-brand-ink">{user.role}</p>
              </div>
            )}
            <IconButton label="Sair" size="sm" onClick={logout}>
              <LogOut size={15} />
            </IconButton>
          </div>
        )}
      </div>
    </aside>
  )
}
