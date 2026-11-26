export const probabilities = {
  New: 5,
  Qualified: 15,
  Proposal: 35,
  Negotiation: 75,
  Won: 100,
  Lost: 0,
} as const
export type Stage = keyof typeof probabilities
export const stages = Object.keys(probabilities) as Stage[]
export const closed = (stage: Stage) => stage === 'Won' || stage === 'Lost'
export const statuses = ['Lead', 'Qualified', 'Customer'] as const
export type ContactStatus = (typeof statuses)[number]
export type Kind = 'organizations' | 'contacts' | 'deals'
export type Cents = number | string | bigint

export interface RecordLink {
  id: number
  name: string
}
export interface Organization extends RecordLink {
  website: string | null
  industry: string | null
  notes: string | null
}
export interface Contact extends RecordLink {
  organization_id: number
  organization_name: string
  status: ContactStatus
  email: string | null
  phone: string | null
  job_title: string | null
}
export interface Deal extends RecordLink {
  organization_id: number
  organization_name: string
  main_contact_id: number | null
  main_contact_name: string | null
  stage: Stage
  value_cents: number
  probability: number
  expected_close_date: string
  actual_close_date: string | null
  close_date: string
  late: boolean
  position: number
}

export interface Totals {
  open_count: number
  open_value_cents: Cents
  expected_revenue_cents: Cents
}
