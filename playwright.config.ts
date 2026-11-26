import { defineConfig } from '@playwright/test'

const webPort = '45173'
export const apiPort = '48000'
const browser = process.env.ACCOUNTABLE_TEST_BROWSER
export const singleProcess = browser === 'chromium-single-process'

export default defineConfig({
  testDir: './e2e',
  forbidOnly: true,
  outputDir: process.env.ACCOUNTABLE_TEST_RESULTS_DIR,
  reporter: process.env.CI ? [['dot'], ['html', { open: 'never' }]] : 'list',
  workers: 1,
  use: {
    channel: browser === 'chromium' || singleProcess ? undefined : 'chrome',
    launchOptions: singleProcess ? { args: ['--single-process'] } : undefined,
    baseURL: `http://127.0.0.1:${webPort}`,
  },
  webServer: {
    command: 'node node_modules/vite/bin/vite.js frontend --config frontend/vite.config.ts',
    url: `http://127.0.0.1:${webPort}`,
    reuseExistingServer: false,
    env: { ACCOUNTABLE_WEB_PORT: webPort, ACCOUNTABLE_API_PORT: apiPort },
  },
})
