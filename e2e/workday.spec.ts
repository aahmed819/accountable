import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

const lateDeal = 'Northline website refresh'
const overdueTask = 'Confirm scope and send revised estimate to Maya.'
const update = 'Reviewed scope and agreed on a revised estimate.'
const contactTask = 'Call Owen to confirm the shoot.'

function timeline(page: Page) {
  return page.getByRole('region', { name: 'Timeline' })
}

function taskGroup(page: Page, group: 'Overdue' | 'Upcoming') {
  return page.getByRole('region', { name: `${group} follow-ups` })
}

function activityRow(page: Page, description: string) {
  return timeline(page).getByRole('listitem').filter({ hasText: description })
}

async function editActivity(page: Page, description: string, due: string) {
  await timeline(page).getByRole('button', { name: `Edit activity: ${description}` }).click()
  const dialog = page.getByRole('dialog', { name: 'Edit activity' })
  await dialog.getByLabel('Follow-up date').fill(due)
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(dialog).toBeHidden()
}

async function logActivity(page: Page, description: string, type: string, date?: string) {
  await timeline(page).getByRole('button', { name: 'Log activity' }).click()
  const dialog = page.getByRole('dialog', { name: 'Log activity' })
  await dialog.getByLabel('Type').selectOption({ label: type })
  await dialog.getByLabel('Description').fill(description)
  if (date) await dialog.getByLabel('Follow-up date').fill(date)
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(dialog).toBeHidden()
  await expect(activityRow(page, description)).toBeVisible()
}

async function stageEdit(page: Page, stage: string) {
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Edit deal' })
  await dialog.getByLabel('Stage').selectOption(stage)
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(dialog).toBeHidden()
}

function formatUsd(cents: number) {
  return `USD ${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

test('works follow-ups, updates a deal, and resumes saved sales work in Chrome', async ({ page, service }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', entry => { if (entry.type() === 'error') errors.push(entry.text()) })
  const nav = page.getByRole('navigation', { name: 'Main navigation' })
  await page.goto('/')
  await page.getByRole('link', { name: 'View pipeline' }).click()
  await expect(page.getByRole('region', { name: 'Pipeline board' })).toBeVisible()
  await nav.getByRole('link', { name: 'Dashboard' }).click()

  const overdue = taskGroup(page, 'Overdue')
  const late = page.getByRole('region', { name: 'Late open deals' })
  await expect(overdue.getByRole('link', { name: overdueTask })).toBeVisible()
  await expect(late.getByRole('link', { name: lateDeal })).toBeVisible()
  const left = await overdue.boundingBox()
  const right = await late.boundingBox()
  expect(left?.y).toBe(right?.y)
  expect(left?.x).toBeLessThan(right!.x)
  const currentDate = await page.locator('.page-date').getAttribute('datetime')
  expect(currentDate).toBeTruthy()

  await overdue.getByRole('link', { name: overdueTask }).click()
  const dealUrl = page.url()
  await expect(page.getByRole('heading', { name: lateDeal })).toBeVisible()
  await expect(timeline(page).getByText('Moved from Qualified to Proposal')).toBeVisible()
  await logActivity(page, update, 'Note')
  await expect(timeline(page).getByRole('listitem').first()).toContainText(update)
  await activityRow(page, overdueTask).getByRole('button', { name: /Mark done/ }).click()
  await expect(activityRow(page, overdueTask)).toContainText('Completed')
  await nav.getByRole('link', { name: 'Dashboard' }).click()
  await expect(overdue.getByRole('link', { name: overdueTask })).toHaveCount(0)

  await page.goto(dealUrl)
  await editActivity(page, overdueTask, '')
  await expect(activityRow(page, overdueTask)).not.toContainText('Completed')
  await editActivity(page, overdueTask, currentDate!)
  await expect(activityRow(page, overdueTask).getByRole('button', { name: /Mark done/ })).toBeVisible()
  await nav.getByRole('link', { name: 'Dashboard' }).click()
  const upcoming = taskGroup(page, 'Upcoming')
  const task = upcoming.getByRole('listitem').filter({ hasText: overdueTask })
  await expect(task).toContainText('Due today')
  await task.getByRole('button', { name: /Mark done/ }).click()
  await expect(task).toHaveCount(0)
  await page.goto(dealUrl)
  await expect(activityRow(page, overdueTask)).toContainText('Completed')

  await nav.getByRole('link', { name: 'Contacts' }).click()
  await page.getByRole('link', { name: 'Owen Ellis', exact: true }).click()
  await logActivity(page, contactTask, 'Call', currentDate!)
  await editActivity(page, contactTask, currentDate!)
  await activityRow(page, contactTask).getByRole('button', { name: /Mark done/ }).click()
  await expect(activityRow(page, contactTask)).toContainText('Completed')
  await activityRow(page, contactTask).getByRole('button', { name: /Delete activity/ }).click()
  const confirm = page.getByRole('dialog', { name: 'Delete activity?' })
  await expect(confirm).toContainText(contactTask)
  await confirm.getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(activityRow(page, contactTask)).toHaveCount(0)

  await page.goto(dealUrl)
  await stageEdit(page, 'Negotiation')
  await expect(timeline(page).getByText('Moved from Proposal to Negotiation')).toBeVisible()
  await service.restart()
  await page.reload()
  await expect(timeline(page).getByText('Moved from Proposal to Negotiation')).toBeVisible()
  await expect(activityRow(page, update)).toBeVisible()
  const beforeResponse = await page.request.get('/api/dashboard')
  const before = await beforeResponse.json()
  const value = 2480000
  await stageEdit(page, 'Won')
  await nav.getByRole('link', { name: 'Dashboard' }).click()

  const revenue = page.getByRole('region', { name: 'Revenue won' })
  const wins = page.getByRole('region', { name: 'Deals won' })
  const oldMonth = before.months.at(-1)
  await revenue.getByText('Monthly revenue values').focus()
  await page.keyboard.press('Enter')
  await wins.getByText('Monthly deal counts').focus()
  await page.keyboard.press('Enter')
  await expect(revenue.locator('details li').last()).toContainText(formatUsd(oldMonth.revenue_cents + value))
  await expect(wins.locator('details li').last().locator('strong')).toHaveText(String(oldMonth.count + 1))
  const funnel = page.getByRole('region', { name: 'Sales funnel' })
  await expect(funnel.getByRole('listitem').filter({ hasText: 'Won' })).toContainText(
    formatUsd(before.funnel.find((row: { stage: string }) => row.stage === 'Won').value_cents + value),
  )
  const totals = page.getByRole('region', { name: 'Pipeline totals' })
  await expect(totals.getByText(formatUsd(before.open_value_cents - value))).toBeVisible()
  await expect(totals.getByText(formatUsd(before.expected_revenue_cents - value * .75))).toBeVisible()

  await page.goto(dealUrl)
  await stageEdit(page, 'Negotiation')
  await nav.getByRole('link', { name: 'Dashboard' }).click()
  await revenue.getByText('Monthly revenue values').click()
  await wins.getByText('Monthly deal counts').click()
  await expect(revenue.locator('details li').last()).toContainText(formatUsd(oldMonth.revenue_cents))
  await expect(wins.locator('details li').last().locator('strong')).toHaveText(String(oldMonth.count))
  await expect(totals.getByText(formatUsd(before.open_value_cents))).toBeVisible()
  expect(errors).toEqual([])
})

test('keeps every cent of large revenue totals in the chart and tooltip', async ({ page }) => {
  const response = await page.request.get('/api/deals')
  expect(response.ok()).toBeTruthy()
  const records: { id: number; stage: string; organization_id: number }[] = await response.json()
  for (const deal of records.filter(deal => deal.stage === 'Won')) {
    expect((await page.request.delete(`/api/deals/${deal.id}`)).ok()).toBeTruthy()
  }
  for (const [index, value] of ['90071992547409.82', '90071992547409.91'].entries()) {
    const created = await page.request.post('/api/deals', { data: {
      name: `Large win ${index + 1}`, organization_id: records[0].organization_id,
      stage: 'Won', value, expected_close_date: '2026-11-24',
    } })
    expect(created.ok()).toBeTruthy()
  }

  await page.goto('/')
  const revenue = page.getByRole('region', { name: 'Revenue won' })
  const amount = 'USD 180,143,985,094,819.73'
  await expect(revenue.locator('.chart-stat').getByText(amount, { exact: true })).toBeVisible()
  await revenue.locator('.recharts-area-dots .recharts-dot').last().hover()
  await expect(revenue.locator('.recharts-tooltip-wrapper')).toContainText(amount)
})
