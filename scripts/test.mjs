import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runTasks } from './run-tasks.mjs'

const scratch = mkdtempSync(join(tmpdir(), 'accountable-test-'))
process.env.ACCOUNTABLE_VITE_CACHE_DIR ??= join(scratch, 'node_modules', '.vite')
process.env.COVERAGE_FILE ??= join(scratch, '.coverage')
const suites = [
  [
    'Frontend (Vitest)',
    process.execPath,
    [
      process.env.npm_execpath, 'run', 'test', '--workspace', 'frontend', '--',
      `--coverage.reportsDirectory=${join(scratch, 'coverage')}`,
    ],
  ],
  ['Backend (pytest)', 'uv', ['run', 'pytest', '--cov']],
]

if (!process.argv.includes('--unit')) {
  suites.push(['End-to-end (Playwright)', process.execPath, ['node_modules/@playwright/test/cli.js', 'test']])
}

try {
  runTasks(suites, 'test suites')
} finally {
  rmSync(scratch, { recursive: true, force: true })
}
