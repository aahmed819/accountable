import { useState } from 'react'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
} from '@dnd-kit/core'
import { Link } from 'react-router-dom'
import { asApiError, save, useResource } from '../api'
import { dateLabel, localInput, money } from '../format'
import { RecordForm } from '../records/RecordForm'
import { closed, type Deal, type Stage, type Totals } from '../types'
import { Icon, LateLabel, Loading, PageHeader, StageLabel } from '../ui'
import { optimisticMove, type Board, type Column, type Move } from './board'
import { MoveDialog } from './MoveDialog'

const detectDrop: CollisionDetection = ({ pointerCoordinates, droppableContainers }) => {
  if (!pointerCoordinates) return []
  const { x, y } = pointerCoordinates
  // Hit-test the visible card first, falling back to its lane for drops in open space.
  const id = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-drop-id]')?.dataset.dropId
  return id && droppableContainers.some((container) => container.id === id) ? [{ id }] : []
}

export function PipelineMetrics({
  totals,
  compact = false,
}: {
  totals: Totals
  compact?: boolean
}) {
  return (
    <>
      <div className="metric">
        <h2>Open pipeline</h2>
        <strong>{money(totals.open_value_cents)}</strong>
        {!compact && <p>{totals.open_count} open deals</p>}
      </div>
      <div className="metric">
        <h2>Expected revenue</h2>
        <strong>{money(totals.expected_revenue_cents)}</strong>
        {!compact && <p>Weighted by close probability</p>}
      </div>
    </>
  )
}

function CardDetails({ deal }: { deal: Deal }) {
  return (
    <>
      <div className="card-organization">{deal.organization_name}</div>
      <div className="card-values">
        <strong>{money(deal.value_cents)}</strong>
        <span>{deal.probability}%</span>
      </div>
      <div className="card-date">
        <time dateTime={deal.close_date} title={dateLabel(deal.close_date, true)}>
          <Icon name="calendar_today" />
          {dateLabel(deal.close_date)}
        </time>
        {deal.late && <LateLabel />}
      </div>
    </>
  )
}

function DealCard({ deal, busy, onMove }: { deal: Deal; busy: boolean; onMove: () => void }) {
  const {
    isDragging,
    listeners,
    setNodeRef: setDragNode,
  } = useDraggable({ id: deal.id, data: { deal }, disabled: busy })
  const dropId = `before-${deal.id}`
  const { isOver, setNodeRef: setDropNode } = useDroppable({
    id: dropId,
    data: { stage: deal.stage, next_id: deal.id },
    disabled: busy,
  })
  return (
    <div ref={setDropNode} data-drop-id={dropId} className="card-slot">
      <article
        className={`deal-card${deal.late ? ' is-late' : ''}${isOver && !isDragging ? ' drop-target' : ''}${isDragging ? ' dragging' : ''}`}
      >
        <div className="card-heading">
          <Link to={`/deals/${deal.id}`}>{deal.name}</Link>
          <button
            type="button"
            ref={setDragNode}
            className="drag-handle"
            {...listeners}
            disabled={busy}
            id={`move-${deal.id}`}
            aria-label={`Move ${deal.name}`}
            title="Move deal"
            onClick={onMove}
          >
            <Icon name="drag_indicator" />
          </button>
        </div>
        <CardDetails deal={deal} />
      </article>
    </div>
  )
}

function ColumnView({
  column,
  busy,
  onAdd,
  onMove,
}: {
  column: Column
  busy: boolean
  onAdd: (stage: Stage) => void
  onMove: (deal: Deal) => void
}) {
  const dropId = `end-${column.stage}`
  const { isOver, setNodeRef } = useDroppable({
    id: dropId,
    data: { stage: column.stage, next_id: null },
    disabled: busy,
  })
  return (
    <section
      ref={setNodeRef}
      data-drop-id={dropId}
      className="board-lane"
      data-stage={column.stage}
      aria-label={`${column.stage} column`}
    >
      <header className="lane-head">
        <h3>
          <StageLabel stage={column.stage} />
          <span className="count">{column.deals.length}</span>
        </h3>
        <dl>
          <div>
            <dt>Open value</dt>
            <dd>{money(column.open_value_cents)}</dd>
          </div>
          <div>
            <dt title="Expected revenue">Expected</dt>
            <dd>{money(column.expected_revenue_cents)}</dd>
          </div>
        </dl>
      </header>
      <div className="lane-content">
        {column.deals.map((deal) => (
          <DealCard key={deal.id} deal={deal} busy={busy} onMove={() => onMove(deal)} />
        ))}
        {!column.deals.length && <p className="empty-list">No deals</p>}
      </div>
      <div className={`lane-end${isOver ? ' drop-target' : ''}`}>
        <button
          type="button"
          className="button lane-add"
          disabled={busy}
          aria-label={`Add deal to ${column.stage}`}
          onClick={() => onAdd(column.stage)}
        >
          <Icon name="add" />
          Add deal
        </button>
      </div>
    </section>
  )
}

export function Pipeline() {
  const resource = useResource<Board>('/pipeline')
  const [adding, setAdding] = useState<Stage>()
  const [moving, setMoving] = useState<Deal>()
  const [active, setActive] = useState<Deal>()
  const [pending, setPending] = useState<Board>()
  const [error, setError] = useState('')
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))
  const board = pending ?? resource.data

  async function move(deal: Deal, destination: Move, restoreFocus = false) {
    if (!board || pending) return
    setMoving(undefined)
    setError('')
    setPending(optimisticMove(board, deal, destination, localInput(new Date()).slice(0, 10)))
    try {
      resource.replace(await save<Board>(`/deals/${deal.id}/move`, 'POST', destination))
    } catch (failure) {
      setError(asApiError(failure).message)
    } finally {
      setPending(undefined)
      if (restoreFocus)
        requestAnimationFrame(() => document.getElementById(`move-${deal.id}`)?.focus())
    }
  }

  function drop({ active, over }: DragEndEvent) {
    setActive(undefined)
    const deal: Deal = active.data.current?.deal
    const destination = over?.data.current as Move | undefined
    if (!deal || !destination || destination.next_id === deal.id) return
    void move(deal, destination)
  }

  if (!board)
    return (
      <>
        <PageHeader title="Pipeline" />
        <Loading error={resource.error} />
      </>
    )
  return (
    <>
      <PageHeader title="Pipeline">
        <button
          type="button"
          className="button primary"
          disabled={Boolean(pending)}
          onClick={() => setAdding('New')}
        >
          <Icon name="add" />
          Add deal
        </button>
      </PageHeader>
      <section className="panel board-summary" aria-label="Pipeline totals">
        <PipelineMetrics totals={board} compact />
        <p className="board-open-count">{board.open_count} open deals</p>
      </section>
      {error && (
        <p className="message error board-error" role="alert">
          {error}
        </p>
      )}
      <div className="board-scroll" role="region" aria-label="Pipeline board">
        <DndContext
          sensors={sensors}
          collisionDetection={detectDrop}
          onDragStart={({ active }) => {
            setError('')
            setActive(active.data.current?.deal)
          }}
          onDragEnd={drop}
          onDragCancel={() => setActive(undefined)}
        >
          <div className="stage-board">
            {[false, true].map((isClosed) => (
              <section
                key={String(isClosed)}
                className={`stage-group${isClosed ? ' closed-group' : ''}`}
              >
                <h2>{isClosed ? 'Closed stages' : 'Open stages'}</h2>
                <div className="stage-columns">
                  {board.columns
                    .filter((column) => closed(column.stage) === isClosed)
                    .map((column) => (
                      <ColumnView
                        key={column.stage}
                        column={column}
                        busy={Boolean(pending)}
                        onAdd={setAdding}
                        onMove={setMoving}
                      />
                    ))}
                </div>
              </section>
            ))}
          </div>
          <DragOverlay dropAnimation={null} style={{ pointerEvents: 'none' }}>
            {active && (
              <div className="deal-card drag-preview">
                <strong>{active.name}</strong>
                <CardDetails deal={active} />
              </div>
            )}
          </DragOverlay>
        </DndContext>
      </div>
      {adding && (
        <RecordForm
          kind="deals"
          stage={adding}
          onClose={() => setAdding(undefined)}
          onSaved={() => {
            setAdding(undefined)
            resource.reload()
          }}
        />
      )}
      {moving && (
        <MoveDialog
          deal={moving}
          board={board}
          onClose={() => setMoving(undefined)}
          onMove={(destination) => void move(moving, destination, true)}
        />
      )}
    </>
  )
}
