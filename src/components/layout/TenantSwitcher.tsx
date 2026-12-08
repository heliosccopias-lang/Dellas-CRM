import { MapPin } from 'lucide-react'
import { useStore } from '../../store'

export function TenantSwitcher() {
  const tenants = useStore((s) => s.tenants)
  const tenantId = useStore((s) => s.tenantId)
  const setTenant = useStore((s) => s.setTenant)
  return (
    <label className="relative hidden items-center gap-2.5 rounded-full border border-line bg-white py-1.5 pr-9 pl-2 lg:flex">
      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-brand-100 text-brand-ink">
        <MapPin size={14} aria-hidden />
      </span>
      <span className="flex flex-col leading-tight">
        <span className="text-[9.5px] font-bold tracking-[0.1em] text-muted uppercase">Unidade</span>
        <select
          value={tenantId}
          onChange={(e) => setTenant(e.target.value)}
          aria-label="Unidade de operação"
          className="max-w-44 appearance-none truncate bg-transparent text-[13px] font-semibold text-ink focus:outline-none"
        >
          {tenants.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </span>
      <span className="pointer-events-none absolute right-3.5 text-xs text-muted" aria-hidden>
        ▾
      </span>
    </label>
  )
}
