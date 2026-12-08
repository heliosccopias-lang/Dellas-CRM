import { closestCenter, DndContext, pointerWithin, type CollisionDetection, DragOverlay, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent, type KeyboardCoordinateGetter } from '@dnd-kit/core'
import { useState } from 'react'
import { OPPORTUNITY_STAGES } from '../../lib/labels'
import type { Opportunity, OpportunityStage, PrintShop, SalesRep } from '../../types'
import { KanbanColumn } from './KanbanColumn'
import { OpportunityCard, OpportunityCardView } from './OpportunityCard'

/** Teclado: setas esquerda/direita pulam de coluna (largura 290 + gap 16). */
const columnJump: KeyboardCoordinateGetter = (event, { currentCoordinates }) => {
  const step = 306
  if (event.code === 'ArrowRight') return { ...currentCoordinates, x: currentCoordinates.x + step }
  if (event.code === 'ArrowLeft') return { ...currentCoordinates, x: currentCoordinates.x - step }
  if (event.code === 'ArrowDown') return { ...currentCoordinates, y: currentCoordinates.y + 60 }
  if (event.code === 'ArrowUp') return { ...currentCoordinates, y: currentCoordinates.y - 60 }
  return undefined
}

/** Mouse/toque: coluna sob o ponteiro. Teclado: coluna mais próxima. */
const collision: CollisionDetection = (args) => (args.pointerCoordinates ? pointerWithin(args) : closestCenter(args))

interface Props {
  opportunities: Opportunity[]
  shops: PrintShop[]
  reps: SalesRep[]
  onMove: (id: string, stage: OpportunityStage) => void
  onOpen: (id: string) => void
}

export function KanbanBoard({ opportunities, shops, reps, onMove, onOpen }: Props) {
  const [activeId, setActiveId] = useState<string | null>(null)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: columnJump }))
  const shop = (id: string) => shops.find((s) => s.id === id)
  const rep = (id: string) => reps.find((r) => r.id === id)
  const active = opportunities.find((o) => o.id === activeId)

  const onDragEnd = (e: DragEndEvent) => {
    setActiveId(null)
    const to = e.over?.id as OpportunityStage | undefined
    const opp = opportunities.find((o) => o.id === e.active.id)
    if (to && opp && opp.stage !== to) onMove(opp.id, to)
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collision}
      onDragStart={(e) => setActiveId(String(e.active.id))}
      onDragEnd={onDragEnd}
      onDragCancel={() => setActiveId(null)}
      accessibility={{
        announcements: {
          onDragStart: ({ active }) => `Pegou ${active.id}.`,
          onDragOver: ({ active, over }) => (over ? `${active.id} sobre a coluna ${OPPORTUNITY_STAGES.find((s) => s.id === over.id)?.label}.` : `${active.id} fora das colunas.`),
          onDragEnd: ({ active, over }) => (over ? `${active.id} solto em ${OPPORTUNITY_STAGES.find((s) => s.id === over.id)?.label}.` : `${active.id} solto.`),
          onDragCancel: ({ active }) => `Movimento de ${active.id} cancelado.`,
        },
      }}
    >
      <div className="scroll-thin -mx-1 flex gap-4 overflow-x-auto px-1 pb-3">
        {OPPORTUNITY_STAGES.map((st) => {
          const list = opportunities.filter((o) => o.stage === st.id)
          return (
            <KanbanColumn key={st.id} id={st.id} label={st.label} color={st.color} count={list.length} total={list.reduce((t, o) => t + o.monthlyValue, 0)} empty={!list.length}>
              {list.map((o) => (
                <OpportunityCard key={o.id} opp={o} shop={shop(o.printShopId)} owner={rep(o.ownerId)} onOpen={() => onOpen(o.id)} />
              ))}
            </KanbanColumn>
          )
        })}
      </div>
      <DragOverlay>{active ? <OpportunityCardView opp={active} shop={shop(active.printShopId)} owner={rep(active.ownerId)} onOpen={() => {}} overlay /> : null}</DragOverlay>
    </DndContext>
  )
}
