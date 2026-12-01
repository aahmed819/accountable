import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

const seaMist = 'rgb(205, 216, 219)'
const black = 'rgb(0, 0, 0)'

async function expectMode(page: Page, mode: 'dark' | 'light') {
  const dark = mode === 'dark'
  const root = page.locator('html')
  await expect(root).toHaveCSS('color-scheme', mode)
  await expect(root).toHaveCSS('background-color', dark ? 'rgb(4, 35, 46)' : 'rgb(240, 244, 245)')
  await expect(page.getByRole('button', { name: 'Dark mode', pressed: dark })).toBeVisible()
}

test('defaults to light, switches by keyboard, and remembers both modes across reloads', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  const navigation = page.getByRole('navigation', { name: 'Main navigation' })
  const toggle = page.getByRole('button', { name: 'Dark mode' })
  const heading = page.getByRole('heading', { level: 1 })
  const totals = page.getByRole('region', { name: 'Pipeline totals' })
  await expectMode(page, 'light')
  await expect(totals).toHaveCSS('background-color', 'rgb(255, 255, 255)')

  await navigation.getByRole('link', { name: 'Pipeline' }).focus()
  await page.keyboard.press('Tab')
  await expect(toggle).toBeFocused()
  await expect(toggle).toHaveCSS('outline-style', 'solid')
  await page.keyboard.press('Space')
  await expectMode(page, 'dark')
  await expect(totals).toHaveCSS('background-color', black)
  await expect(heading).toHaveText('Dashboard')
  await expect(heading).toHaveCSS('color', seaMist)

  for (const section of ['Contacts', 'Deals', 'Pipeline', 'Organizations']) {
    await navigation.getByRole('link', { name: section }).click()
    await expect(heading).toHaveText(section)
    await expect(heading).toHaveCSS('color', seaMist)
    await expectMode(page, 'dark')
  }
  const organizations = page.getByRole('region', { name: 'Organizations table' })
  await organizations.getByRole('link', { name: 'Northline Studio', exact: true }).click()
  await expect(heading).toHaveText('Northline Studio')
  await expectMode(page, 'dark')
  await page.reload()
  await expect(heading).toHaveText('Northline Studio')
  await expectMode(page, 'dark')

  await page.setViewportSize({ width: 700, height: 320 })
  await navigation.getByRole('link', { name: 'Pipeline' }).focus()
  await page.keyboard.press('Tab')
  await expect(toggle).toBeFocused()
  await expect(toggle).toBeInViewport({ ratio: 1 })
  await expect(toggle).toHaveCSS('outline-style', 'solid')
  await page.keyboard.press('Enter')
  await expectMode(page, 'light')
  await page.reload()
  await expectMode(page, 'light')
})

test('keeps the icon-only toggle visible in forced colors', async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 850 })
  await page.emulateMedia({ forcedColors: 'active' })
  await page.goto('/')
  const toggle = page.getByRole('button', { name: 'Dark mode' })
  const icon = toggle.locator('.theme-icon')

  async function expectVisibleCrescent() {
    const colors = await icon.evaluate(element => {
      const button = getComputedStyle(element.closest('button')!)
      return {
        crescent: getComputedStyle(element, '::before').backgroundColor,
        text: button.color,
        background: button.backgroundColor,
      }
    })
    expect(colors.crescent).toBe(colors.text)
    expect(colors.crescent).not.toBe(colors.background)
  }

  await expect(toggle.getByText('Dark mode')).toBeHidden()
  await expectVisibleCrescent()
  await expect(toggle).toHaveCSS('border-top-width', '0px')
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await expectVisibleCrescent()
  await expect(toggle).toHaveCSS('border-top-style', 'solid')
  await expect(toggle).toHaveCSS('border-top-width', '1px')
})

test('applies the saved dark palette before the app module loads on reload', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Dark mode' }).click()
  await page.route('**/src/main.tsx', route => route.abort())
  await page.reload()

  await expect(page.locator('#root')).toBeEmpty()
  const html = page.locator('html')
  await expect(html).toHaveCSS('background-color', 'rgb(4, 35, 46)')
  await expect(html).toHaveCSS('color-scheme', 'dark')
})

test('uses the dark palette for charts, dialogs, and field validation', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Dark mode' }).click()
  const wins = page.getByRole('region', { name: 'Deals won' })
  const countLabel = wins.locator('.recharts-label').first()
  await expect(countLabel).toBeVisible()
  await expect(countLabel).toHaveCSS('fill', seaMist)

  await wins.locator('.recharts-surface').first().hover()
  const tooltip = wins.locator('.recharts-default-tooltip')
  await expect(tooltip).toBeVisible()
  await expect(tooltip).toHaveCSS('background-color', black)
  await expect(tooltip.getByText('Deals won', { exact: true })).toHaveCSS('color', seaMist)

  await page.getByRole('navigation').getByRole('link', { name: 'Deals' }).click()
  await page.getByRole('button', { name: 'Edit Northline website refresh' }).click()
  const dialog = page.getByRole('dialog', { name: 'Edit deal' })
  await expect(dialog).toHaveCSS('background-color', black)
  await expect(dialog).toHaveCSS('color', seaMist)
  await expect(dialog.getByLabel('Expected close date')).toHaveCSS('color-scheme', 'dark')
  const name = dialog.getByLabel('Name')
  await name.fill('')
  await dialog.getByRole('button', { name: 'Save' }).click()
  const validation = dialog.getByRole('alert')
  await expect(validation).toBeVisible()
  await expect(validation).toHaveCSS('color', 'rgb(255, 153, 176)')
  await expect(name).toHaveAttribute('aria-invalid', 'true')
})
