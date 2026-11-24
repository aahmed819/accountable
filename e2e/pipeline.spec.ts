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
  await move.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: `Move ${name}` })
  const stageSelect = dialog.getByLabel('Destination stage')
  if (await stageSelect.inputValue() !== stage) await stageSelect.selectOption(stage)
  const select = dialog.getByLabel('Position')
  await select.focus()
  const positionIndex = (await select.getByRole('option').allTextContents()).indexOf(position)
  expect(positionIndex).toBeGreaterThanOrEqual(0)
  await page.keyboard.press('Home')
  for (let index = 0; index < positionIndex; index++) await page.keyboard.press('ArrowDown')
  await expect(select).toHaveValue(await select.getByRole('option', { name: position, exact: true }).getAttribute('value') ?? '')
  await dialog.getByRole('button', { name: 'Move deal' }).focus()
  await page.keyboard.press('Enter')
  await expect(dialog).toBeHidden()
  await expect(move).toBeEnabled()
}

async function dragBefore(page: Page, source: Locator, destination: Locator) {
  const handle = source.locator('.drag-handle')
  await handle.scrollIntoViewIfNeeded()
  await destination.scrollIntoViewIfNeeded()
  const from = await handle.boundingBox()
  const to = await destination.boundingBox()
  if (!from || !to) throw new Error('Could not locate the drag handle or destination card.')
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(to.x + to.width / 2, to.y + 2, { steps: 18 })
  await page.mouse.up()
}

test('adds, reorders, drags, and moves a deal while preserving exact board positions', async ({ page }) => {
  await page.goto('/pipeline')
  const proposal = column(page, 'Proposal')
  await expect(cardNames(proposal).first()).toBeVisible()
  const proposalBefore = await cardNames(proposal).allTextContents()
  expect(proposalBefore.length).toBeGreaterThan(1)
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
  await dragBefore(page, pilot, destination)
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
  await expect(lateCard.getByText('Late', { exact: true })).toBeVisible()
  const totals = await page.getByRole('region', { name: 'Pipeline totals' }).locator('.metric strong').allTextContents()
  await page.getByRole('navigation').getByRole('link', { name: 'Dashboard' }).click()
  await expect(page.getByRole('region', { name: 'Pipeline totals' }).locator('.metric strong')).toHaveText(totals)
  await page.getByRole('navigation').getByRole('link', { name: 'Deals' }).click()
  const lateRow = page.getByRole('row').filter({ has: page.getByRole('link', { name: 'Northline website refresh' }) })
  await expect(lateRow.getByText('Late', { exact: true })).toBeVisible()
})
