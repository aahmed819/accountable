import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const event = JSON.parse(readFileSync(0, 'utf8'))

// A failure continues the turn once. The next stop can complete.
if (event.stop_hook_active) process.exit(0)

const result = spawnSync('npm', ['run', 'check:quick'], {
  cwd: fileURLToPath(new URL('../../', import.meta.url)),
  encoding: 'utf8',
  timeout: 120_000,
  shell: process.platform === 'win32',
})

if (result.status !== 0) {
  const output = [result.error?.message, result.stdout, result.stderr].filter(Boolean).join('\n').trim()
  const excerpt = output.length > 8_000
    ? `${output.slice(0, 3_000)}\n…\n${output.slice(-5_000)}`
    : output
  console.log(JSON.stringify({
    decision: 'block',
    reason: `npm run check:quick failed. Review and fix the failures before ending the turn.\n\n${excerpt}`,
  }))
}
