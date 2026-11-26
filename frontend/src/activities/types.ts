export const activityTypes = ['note', 'call', 'email'] as const
export type ActivityType = (typeof activityTypes)[number]
export type ActivityOwner = 'contacts' | 'deals'

interface Event {
  id: number
  description: string
  occurred_at: string
}
export interface Activity extends Event {
  event: 'activity'
  type: ActivityType
  follow_up_date: string | null
  completed_at: string | null
}
export interface StageEvent extends Event {
  event: 'stage'
}
export type TimelineEvent = StageEvent | Activity

export const activityNames = { note: 'Note', call: 'Call', email: 'Email' } as const
export const activityIcons = {
  note: 'notes',
  call: 'call',
  email: 'mail',
  stage: 'view_kanban',
} as const
