import { useStore } from '../../store'
import { Avatar } from '../ui'

export function UserMenu() {
  const user = useStore((s) => s.reps.find((r) => r.id === s.currentUserId))
  if (!user) return null
  return (
    <div className="flex items-center gap-2.5">
      <Avatar name={user.name} size={40} />
      <div className="hidden leading-tight xl:block">
        <p className="text-sm font-semibold text-ink">{user.name}</p>
        <p className="text-[11px] font-semibold text-brand-ink">{user.role}</p>
      </div>
    </div>
  )
}
