import { spawnSync } from 'node:child_process'

const suites = [
  ['Frontend (Vitest)', process.execPath, [process.env.npm_execpath, 'run', 'test', '--workspace', 'frontend']],
  ['Backend (pytest)', 'uv', ['run', 'pytest']],
  ['End-to-end (Playwright)', process.execPath, ['node_modules/@playwright/test/cli.js', 'test']],
]

const failed = []
for (const [name, command, args] of suites) {
  console.log(`\n--- ${name} ---`)
  const result = spawnSync(command, args, { stdio: 'inherit' })
  if (result.error) console.error(result.error.message)
  if (result.signal) console.error(`Test process stopped by ${result.signal}`)
  if (result.status !== 0) failed.push(name)
}

if (failed.length) {
  console.error(`\nFailed suites: ${failed.join(', ')}`)
  process.exitCode = 1
} else {
  console.log('\nAll test suites passed.')
}
