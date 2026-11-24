import type { Locator, Page } from '@playwright/test'
import { expect, test } from './fixtures'

function column(page: Page, stage: string) {
  return page.getByRole('region', { name: `${stage} column` })
}

function cardNames(lane: Locator) {
  return lane.getByRole('article').getByRole('link')
}

async function moveWithKeyboard(page: Page, name: string, stage: string, position: string) {
  const move = page.getByRole('button', { name: `Move ${name}`, exact: true })
  await move.press('Enter')
  const dialog = page.getByRole('dialog', { name: `Move ${name}` })
  await dialog.getByLabel('Destination stage').selectOption(stage)
  await dialog.getByLabel('Position').selectOption({ label: position })
  await dialog.getByRole('button', { name: 'Move deal' }).press('Enter')
  await expect(dialog).toBeHidden()
  await expect(move).toBeFocused()
}

async function dragTo(page: Page, source: Locator, destination: Locator) {
  const handle = source.locator('.drag-handle')
  await expect(handle).toBeEnabled()
  await handle.scrollIntoViewIfNeeded()
  await destination.scrollIntoViewIfNeeded()
  const from = await handle.boundingBox()
  const to = await destination.boundingBox()
  if (!from || !to) throw new Error('Could not locate the drag handle or destination card.')
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 18 })
  await page.mouse.up()
}

test('adds, reorders, drags, and moves a deal while preserving exact board positions', async ({ page }) => {
  await page.goto('/pipeline')
  const proposal = column(page, 'Proposal')
  await expect(cardNames(proposal).first()).toBeVisible()
  const proposalBefore = await cardNames(proposal).allTextContents()
  expect(proposalBefore.length).toBeGreaterThan(1)
  await page.getByRole('button', { name: 'Add deal', exact: true }).click()
  const quickAdd = page.getByRole('dialog', { name: 'Add deal' })
  await expect(quickAdd.getByLabel('Stage')).toHaveValue('New')
  await quickAdd.getByRole('button', { name: 'Cancel' }).click()
  await expect(quickAdd).toBeHidden()

  const initial = column(page, 'New')
  const initialNames = await cardNames(initial).allTextContents()
  await initial.getByRole('button', { name: 'Add deal to New' }).click()
  let dialog = page.getByRole('dialog', { name: 'Add deal' })
  await expect(dialog.getByLabel('Stage')).toHaveValue('New')
  await dialog.getByLabel('Name').fill('Board pilot')
  await dialog.getByLabel('Organization').selectOption({ label: 'Northline Studio' })
  await dialog.getByLabel('Value (USD)').fill('499.99')
  await dialog.getByLabel('Probability (%)').fill('43')
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(cardNames(initial)).toHaveText([...initialNames, 'Board pilot'])

  await moveWithKeyboard(page, 'Board pilot', 'New', `Before ${initialNames[0]}`)
  await page.reload()
  await expect(cardNames(initial)).toHaveText(['Board pilot', ...initialNames])
  const pilot = page.getByRole('article').filter({ has: page.getByRole('link', { name: 'Board pilot', exact: true }) })
  await expect(pilot).toContainText('43%')
  await pilot.getByRole('link', { name: 'Board pilot' }).click()
  const detail = page.url()
  const timeline = page.getByRole('region', { name: 'Timeline' })
  await expect(timeline.getByText('Added in New')).toBeVisible()
  await expect(timeline.getByText('Moved from', { exact: false })).toHaveCount(0)
  await page.getByRole('navigation').getByRole('link', { name: 'Pipeline' }).click()
  await expect(pilot).toBeVisible()

  const destination = proposal.getByRole('article').filter({ has: page.getByRole('link', { name: proposalBefore[1], exact: true }) })
  await dragTo(page, pilot, destination)
  await expect(cardNames(proposal)).toHaveText([proposalBefore[0], 'Board pilot', ...proposalBefore.slice(1)])
  await expect(pilot).toContainText('35%')
  await expect(pilot.getByRole('button', { name: 'Move Board pilot' })).toBeEnabled()
  await page.reload()
  await expect(cardNames(proposal)).toHaveText([proposalBefore[0], 'Board pilot', ...proposalBefore.slice(1)])
  await pilot.getByRole('link', { name: 'Board pilot' }).click()
  expect(page.url()).toBe(detail)
  await expect(timeline.getByText('Moved from New to Proposal')).toBeVisible()
  await expect(timeline.getByText('Moved from', { exact: false })).toHaveCount(1)

  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  dialog = page.getByRole('dialog', { name: 'Edit deal' })
  await dialog.getByLabel('Stage').selectOption('Negotiation')
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByText('75%', { exact: true })).toBeVisible()
  await page.getByRole('navigation').getByRole('link', { name: 'Pipeline' }).click()
  await expect(cardNames(column(page, 'Negotiation')).last()).toHaveText('Board pilot')
  const qualified = column(page, 'Qualified')
  await expect(cardNames(qualified).first()).toBeVisible()
  const qualifiedBefore = await cardNames(qualified).allTextContents()
  await moveWithKeyboard(page, 'Board pilot', 'Qualified', `Before ${qualifiedBefore[0]}`)
  await expect(cardNames(qualified)).toHaveText(['Board pilot', ...qualifiedBefore])
  await expect(pilot).toContainText('15%')

  for (const stage of ['Won', 'Lost']) {
    await expect(column(page, stage).getByText('USD 0.00', { exact: true })).toHaveCount(2)
  }
  const lateCard = proposal.getByRole('article').filter({ has: page.getByRole('link', { name: 'Northline website refresh' }) })
  await expect(lateCard.getByText(/Late$/)).toBeVisible()
  const totals = await page.getByRole('region', { name: 'Pipeline totals' }).locator('.metric strong').allTextContents()
  await page.getByRole('navigation').getByRole('link', { name: 'Dashboard' }).click()
  await expect(page.getByRole('region', { name: 'Pipeline totals' }).locator('.metric strong')).toHaveText(totals)
  await page.getByRole('navigation').getByRole('link', { name: 'Deals' }).click()
  const lateRow = page.getByRole('row').filter({ has: page.getByRole('link', { name: 'Northline website refresh' }) })
  await expect(lateRow.getByText(/Late$/)).toBeVisible()
})

test('accepts drops on the empty state and in open space around cards', async ({ page }) => {
  const response = await page.request.get('/api/deals')
  expect(response.ok()).toBeTruthy()
  const deals: { id: number; stage: string }[] = await response.json()
  for (const deal of deals.filter(deal => deal.stage === 'Qualified')) {
    expect((await page.request.delete(`/api/deals/${deal.id}`)).ok()).toBeTruthy()
  }

  await page.goto('/pipeline')
  const initial = column(page, 'New')
  const qualified = column(page, 'Qualified')
  const source = initial.getByRole('article').first()
  await expect(source).toBeVisible()
  const [first, second] = await cardNames(initial).allTextContents()

  await dragTo(page, source, qualified.getByText('No deals'))
  await expect(cardNames(qualified)).toHaveText([first])
  await expect(source).toContainText(second)

  await dragTo(page, source, qualified.getByRole('heading', { name: /Qualified/ }))
  await expect(cardNames(qualified)).toHaveText([first, second])
  await expect(qualified.getByRole('button', { name: `Move ${second}`, exact: true })).toBeEnabled()
  await page.reload()
  await expect(cardNames(qualified)).toHaveText([first, second])
})
