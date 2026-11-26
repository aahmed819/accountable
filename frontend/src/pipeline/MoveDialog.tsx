import { useState } from 'react'
import { stages, type Deal, type Stage } from '../types'
import { Field, FormActions, Modal } from '../ui'
import type { Board, Move } from './board'

export function MoveDialog({
  deal,
  board,
  onClose,
  onMove,
}: {
  deal: Deal
  board: Board
  onClose: () => void
  onMove: (move: Move) => void
}) {
  const [stage, setStage] = useState(deal.stage)
  const cards = board.columns.find((column) => column.stage === stage)?.deals ?? []
  const [before, setBefore] = useState(
    String(cards[cards.findIndex((card) => card.id === deal.id) + 1]?.id ?? ''),
  )

  return (
    <Modal title={`Move ${deal.name}`} onClose={onClose}>
      <form
        className="record-form"
        onSubmit={(event) => {
          event.preventDefault()
          onMove({ stage, next_id: before ? Number(before) : null })
        }}
      >
        <Field label="Destination stage">
          <select
            value={stage}
            onChange={(event) => {
              setStage(event.target.value as Stage)
              setBefore('')
            }}
          >
            {stages.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </Field>
        <Field label="Position">
          <select value={before} onChange={(event) => setBefore(event.target.value)}>
            {cards
              .filter((card) => card.id !== deal.id)
              .map((card) => (
                <option key={card.id} value={card.id}>
                  Before {card.name}
                </option>
              ))}
            <option value="">End of column</option>
          </select>
        </Field>
        <FormActions onClose={onClose} busy={false} action="Move deal" />
      </form>
    </Modal>
  )
}
