import { useMemo, useState } from 'react'
import { CalendarCheck, CheckCircle2, Circle, ListTodo, Pencil, Phone, Plus, Repeat, Trash2 } from 'lucide-react'
import { PageHeader } from '../../components/layout'
import { Avatar, Badge, Button, Card, ConfirmDialog, EmptyState, FilterBar, FilterSelect, IconButton, KpiCard, KpiRow, toast } from '../../components/ui'
import { activityTypeLabel, CITIES, options, priorityLabel } from '../../lib/labels'
import { cn, formatRelative } from '../../lib/utils'
import { useStore } from '../../store'
import type { Activity } from '../../types'
import { ActivityForm } from './ActivityForm'

const PERIODS = [
  { value: 'hoje', label: 'Hoje' },
  { value: '7', label: 'Próximos 7 dias' },
  { value: 'atrasadas', label: 'Atrasadas' },
  { value: 'concluidas', label: 'Concluídas' },
]
const typeIcon = { ligacao: Phone, visita: CalendarCheck, follow_up: Repeat, tarefa: ListTodo }

export function ActivitiesPage() {
  const s = useStore()
  const [owner, setOwner] = useState('')
  const [city, setCity] = useState('')
  const [period, setPeriod] = useState('')
  const [type, setType] = useState('')
  const [edit, setEdit] = useState<Activity | 'new' | null>(null)
  const [del, setDel] = useState<Activity | null>(null)
  const now = new Date()
  const todayKey = now.toDateString()

  const rows = useMemo(() => {
    return s.activities
      .filter((a) => {
        const shop = s.printShops.find((p) => p.id === a.printShopId)
        if (owner && a.ownerId !== owner) return false
        if (city && shop?.city !== city) return false
        if (type && a.type !== type) return false
        const d = new Date(a.dueAt)
        if (period === 'hoje') return d.toDateString() === todayKey
        if (period === '7') return !a.done && d.getTime() >= Date.now() - 3600000 && d.getTime() <= Date.now() + 7 * 86400000
        if (period === 'atrasadas') return !a.done && d.getTime() < Date.now()
        if (period === 'concluidas') return a.done
        return true
      })
      .sort((a, b) => Number(a.done) - Number(b.done) || a.dueAt.localeCompare(b.dueAt))
  }, [s.activities, s.printShops, owner, city, period, type, todayKey])

  const pending = s.activities.filter((a) => !a.done)
  const today = pending.filter((a) => new Date(a.dueAt).toDateString() === todayKey).length
  const late = pending.filter((a) => new Date(a.dueAt).getTime() < Date.now()).length
  const visits = pending.filter((a) => a.type === 'visita').length

  return (
    <>
      <PageHeader
        badge="Agenda comercial"
        title="Atividades Comerciais"
        subtitle="Ligações, visitas, follow-ups e tarefas da equipe — agrupe as visitas por cidade."
        actions={
          <Button onClick={() => setEdit('new')}>
            <Plus size={16} aria-hidden /> Nova atividade
          </Button>
        }
      />
      <KpiRow>
        <KpiCard label="Pendentes" icon={<ListTodo size={17} />} value={pending.length} caption={`${s.activities.length - pending.length} concluída(s)`} />
        <KpiCard label="Para hoje" icon={<CalendarCheck size={17} />} tone="dark" value={today} caption="Na agenda de hoje" />
        <KpiCard label="Visitas agendadas" icon={<CalendarCheck size={17} />} value={visits} caption="Demonstrações do Agenda Fit" />
        <KpiCard label="Atrasadas" icon={<Circle size={17} />} tone={late ? 'danger' : 'brand'} value={late} caption={late ? 'Reagendar ou concluir' : 'Nada atrasado'} />
      </KpiRow>
      <Card className="flex flex-col gap-4 p-4 sm:p-5">
        <FilterBar info={`Exibindo ${rows.length} de ${s.activities.length} atividades`}>
          <FilterSelect label="Consultor" value={owner} onChange={setOwner} options={s.reps.map((r) => ({ value: r.id, label: r.name }))} />
          <FilterSelect label="Período" value={period} onChange={setPeriod} options={PERIODS} />
          <FilterSelect label="Cidade" value={city} onChange={setCity} options={CITIES.map((c) => ({ value: c, label: c }))} />
          <FilterSelect label="Tipo" value={type} onChange={setType} options={options(activityTypeLabel)} />
        </FilterBar>
        {rows.length === 0 ? (
          <EmptyState title="Nenhuma atividade" description="Ajuste os filtros ou crie uma nova atividade." />
        ) : (
          <ul className="flex flex-col gap-2.5">
            {rows.map((a) => {
              const shop = s.printShops.find((p) => p.id === a.printShopId)
              const rep = s.reps.find((r) => r.id === a.ownerId)
              const lateItem = !a.done && new Date(a.dueAt).getTime() < Date.now()
              const Icon = typeIcon[a.type]
              return (
                <li key={a.id} className={cn('flex flex-col gap-3 rounded-[18px] border border-line bg-white p-4 sm:flex-row sm:items-center', a.done && 'opacity-60')}>
                  <button
                    type="button"
                    aria-label={a.done ? 'Marcar como pendente' : 'Marcar como concluída'}
                    onClick={() => {
                      s.toggleActivity(a.id)
                      if (!a.done) toast('Atividade concluída', a.title)
                    }}
                    className={cn('inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border', a.done ? 'border-dark-950 bg-dark-950 text-white' : 'border-line text-muted hover:border-brand hover:text-brand-ink')}
                  >
                    {a.done ? <CheckCircle2 size={18} /> : <Icon size={17} />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className={cn('font-semibold text-ink', a.done && 'line-through')}>{a.title}</p>
                    <p className="text-xs text-muted">
                      {activityTypeLabel[a.type]} · {shop?.name} · {shop?.city}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={a.priority === 'high' ? 'danger' : a.priority === 'medium' ? 'warning' : 'muted'}>{priorityLabel[a.priority]}</Badge>
                    <span className={cn('rounded-full px-2.5 py-1 text-xs font-semibold', lateItem ? 'bg-danger-50 text-danger' : 'bg-surface-muted text-ink')}>{formatRelative(a.dueAt)}</span>
                    {rep && (
                      <span className="flex items-center gap-1.5 text-xs font-semibold">
                        <Avatar name={rep.name} size={24} /> {rep.name.split(' ')[0]}
                      </span>
                    )}
                    <IconButton size="sm" label="Editar atividade" onClick={() => setEdit(a)}>
                      <Pencil size={13} />
                    </IconButton>
                    <IconButton size="sm" label="Excluir atividade" onClick={() => setDel(a)}>
                      <Trash2 size={13} />
                    </IconButton>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </Card>
      {edit && <ActivityForm initial={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} />}
      <ConfirmDialog
        open={!!del}
        onClose={() => setDel(null)}
        title="Excluir atividade"
        message={`Excluir “${del?.title}”?`}
        onConfirm={() => {
          if (del) s.deleteActivity(del.id)
          toast('Atividade excluída', undefined, 'info')
        }}
      />
    </>
  )
}
