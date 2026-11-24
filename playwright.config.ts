import { defineConfig } from '@playwright/test'

const webPort = '45173'
export const apiPort = '48000'

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  use: { channel: 'chrome', baseURL: `http://127.0.0.1:${webPort}` },
  webServer: {
    command: 'node node_modules/vite/bin/vite.js frontend --config frontend/vite.config.ts',
    url: `http://127.0.0.1:${webPort}`,
    reuseExistingServer: false,
    env: { ACCOUNTABLE_WEB_PORT: webPort, ACCOUNTABLE_API_PORT: apiPort },
  },
})
