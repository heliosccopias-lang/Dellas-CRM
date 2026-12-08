import { useDraggable } from '@dnd-kit/core'
import { CalendarDays, Sparkles } from 'lucide-react'
import { planLabel, printShopTypeLabel } from '../../lib/labels'
import { cn, formatBRL, formatDate, formatRelative } from '../../lib/utils'
import type { Opportunity, PrintShop, SalesRep } from '../../types'
import { Avatar, Badge, Button } from '../ui'

interface Props {
  opp: Opportunity
  shop?: PrintShop
  owner?: SalesRep
  onOpen: () => void
  overlay?: boolean
}

export function OpportunityCardView({ opp, shop, owner, onOpen, overlay, dragging }: Props & { dragging?: boolean }) {
  return (
    <div
      className={cn(
        'flex flex-col gap-3 rounded-[18px] border border-line bg-white p-4 shadow-[var(--shadow-soft)] transition',
        dragging && 'opacity-40',
        overlay && 'rotate-1 shadow-[var(--shadow-pop)]',
        !overlay && 'hover:-translate-y-px hover:border-brand-300',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold tracking-wide text-muted">{opp.id}</span>
        {opp.dossierId && (
          <Badge tone="dark" className="!px-2 !text-[10px]">
            <Sparkles size={10} aria-hidden /> Dossiê IA
          </Badge>
        )}
      </div>
      <div>
        <p className="text-sm leading-snug font-semibold text-ink">{shop?.name ?? '—'}</p>
        <p className="mt-0.5 text-xs text-muted">
          Plano {planLabel[opp.planId]}
          {opp.units > 1 ? ` · ${opp.units} unidades` : ''} · {shop ? printShopTypeLabel[shop.type] : ''}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2 rounded-[14px] bg-surface-muted p-2.5">
        <div>
          <p className="text-[10px] font-semibold tracking-wide text-muted uppercase">Valor</p>
          <p className="text-sm font-bold text-money">
            {formatBRL(opp.monthlyValue)}
            <span className="text-[11px] font-light text-muted">/mês</span>
          </p>
        </div>
        <div>
          <p className="text-[10px] font-semibold tracking-wide text-muted uppercase">% Prob.</p>
          <p className="text-sm font-bold text-ink">{opp.probability}%</p>
        </div>
      </div>
      {opp.stage === 'lost' && opp.lostReason && <p className="rounded-full bg-danger-50 px-3 py-1 text-[11px] font-semibold text-danger">Motivo: {opp.lostReason}</p>}
      <div className="flex items-center justify-between gap-2 text-xs">
        {owner && (
          <span className="flex min-w-0 items-center gap-1.5">
            <Avatar name={owner.name} size={22} />
            <span className="truncate font-semibold text-body">{owner.name.split(' ')[0]}</span>
          </span>
        )}
        <span className="flex shrink-0 items-center gap-1 text-muted">
          <CalendarDays size={12} aria-hidden />
          {opp.stage === 'visit' && opp.visitAt ? formatRelative(opp.visitAt) : formatDate(opp.expectedClose)}
        </span>
      </div>
      <Button
        size="sm"
        variant="secondary"
        className="w-full"
        onPointerDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
        onClick={onOpen}
      >
        Ver Detalhes & Proposta
      </Button>
    </div>
  )
}

export function OpportunityCard(props: Props) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: props.opp.id })
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      aria-roledescription="cartão arrastável"
      aria-label={`${props.opp.id} — ${props.shop?.name ?? ''}. Espaço para pegar, setas para mover entre colunas.`}
      className="cursor-grab touch-none rounded-[18px] active:cursor-grabbing"
    >
      <OpportunityCardView {...props} dragging={isDragging} />
    </div>
  )
}
