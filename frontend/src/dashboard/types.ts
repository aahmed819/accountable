import type { Activity, ActivityOwner, TimelineEvent } from '../activities/types'
import type { Cents, Deal, Stage, Totals } from '../types'

interface Owner {
  owner_kind: ActivityOwner
  owner_id: number
  owner_name: string
}
export type Recent = TimelineEvent & Owner
export type Task = Activity & Owner & { follow_up_date: string; due_today: boolean }
export interface Month {
  month: string
  revenue_cents: Cents
  count: number
}
export interface FunnelStep {
  stage: Stage
  value_cents: Cents
}
export interface DashboardData extends Totals {
  today: string
  stages: (Totals & { stage: Stage })[]
  late_deals: Deal[]
  overdue: Task[]
  upcoming: Task[]
  recent_activity: Recent[]
  months: Month[]
  funnel: FunnelStep[]
}
