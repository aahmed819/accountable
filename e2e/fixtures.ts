import { expect, test as base } from '@playwright/test'
import { spawn, spawnSync, type ChildProcessWithoutNullStreams } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { apiPort, singleProcess } from '../playwright.config'

type Service = { restart: () => Promise<void>; reset: () => void }

// Chromium's single-process mode needs a fresh browser for each test context.
const browserTest = singleProcess ? base.extend({
  context: async ({ playwright, launchOptions, baseURL }, use) => {
    const browser = await playwright.chromium.launch(launchOptions)
    try {
      await use(await browser.newContext({ baseURL }))
    } finally {
      await browser.close()
    }
  },
}) : base

export const test = browserTest.extend<{ service: Service }>({
  service: [async ({}, use) => {
    const directory = await mkdtemp(join(tmpdir(), 'accountable-e2e-'))
    const env = { ...process.env, ACCOUNTABLE_DB_PATH: join(directory, 'app.sqlite3'), ACCOUNTABLE_API_PORT: apiPort }
    let server: ChildProcessWithoutNullStreams | undefined

    async function start() {
      const child = spawn('uv', ['run', '-m', 'backend.dev'], { env, stdio: 'pipe' })
      child.stdin.on('error', () => {})
      child.stdout.resume()
      server = child
      await new Promise<void>((resolve, reject) => {
        let output = ''
        const timer = setTimeout(() => fail(new Error(`Backend startup timed out:\n${output}`)), 15_000)
        function fail(error: Error) { clearTimeout(timer); reject(error) }
        child.once('error', fail)
        child.once('exit', code => fail(new Error(`Backend exited with ${code}:\n${output}`)))
        child.stderr.on('data', chunk => {
          output += chunk.toString()
          if (output.includes('Uvicorn running on')) {
            clearTimeout(timer)
            resolve()
          }
        })
      })
    }

    async function stop() {
      const child = server
      server = undefined
      if (!child || child.exitCode !== null || child.signalCode !== null || !child.pid) return
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => {
          child.kill()
          reject(new Error('Backend did not stop after closing its input.'))
        }, 5000)
        child.once('exit', () => { clearTimeout(timer); resolve() })
        child.stdin.end()
      })
    }

    try {
      await start()
      await use({
        restart: async () => { await stop(); await start() },
        reset: () => {
          const result = spawnSync('uv', ['run', '-m', 'backend.seed'], { env, input: 'RESET\n', encoding: 'utf8' })
          expect(result.status, result.stderr).toBe(0)
          expect(result.stdout).toContain('Sample data restored.')
        },
      })
    } finally {
      try { await stop() } finally { await rm(directory, { recursive: true, force: true }) }
    }
  }, { auto: true }],
})

export { expect }
