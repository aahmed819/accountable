import type { Kind } from '../types'

export const labels: Record<Kind, { one: string; many: string }> = {
  organizations: { one: 'organization', many: 'Organizations' },
  contacts: { one: 'contact', many: 'Contacts' },
  deals: { one: 'deal', many: 'Deals' },
}
