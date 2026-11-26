import { closed, probabilities, type Deal, type Stage, type Totals } from '../types'

export interface Column extends Totals {
  stage: Stage
  deals: Deal[]
}
export interface Board extends Totals {
  columns: Column[]
}
export interface Move {
  stage: Stage
  next_id: number | null
}

export function optimisticMove(board: Board, deal: Deal, move: Move, today: string): Board {
  const moved =
    deal.stage === move.stage
      ? deal
      : {
          ...deal,
          stage: move.stage,
          probability: probabilities[move.stage],
          close_date: closed(move.stage) ? today : deal.expected_close_date,
          actual_close_date: closed(move.stage) ? today : null,
          late: !closed(move.stage) && deal.expected_close_date < today,
        }
  const columns = board.columns.map((column) => {
    if (column.stage !== deal.stage && column.stage !== move.stage) return column
    const records = column.deals.filter((card) => card.id !== deal.id)
    if (column.stage === move.stage) {
      const index =
        move.next_id === null
          ? records.length
          : records.findIndex((card) => card.id === move.next_id)
      records.splice(index < 0 ? records.length : index, 0, moved)
    }
    const open = !closed(column.stage)
    return {
      stage: column.stage,
      deals: records,
      open_count: open ? records.length : 0,
      open_value_cents: open
        ? records.reduce((sum, card) => sum + BigInt(card.value_cents), 0n)
        : 0n,
      expected_revenue_cents: open
        ? records.reduce(
            (sum, card) => sum + (BigInt(card.value_cents) * BigInt(card.probability) + 50n) / 100n,
            0n,
          )
        : 0n,
    }
  })
  return {
    columns,
    open_count: columns.reduce((sum, column) => sum + column.open_count, 0),
    open_value_cents: columns.reduce((sum, column) => sum + BigInt(column.open_value_cents), 0n),
    expected_revenue_cents: columns.reduce(
      (sum, column) => sum + BigInt(column.expected_revenue_cents),
      0n,
    ),
  }
}
