import { spawnSync } from 'node:child_process'

const suites = [
  [process.execPath, [process.env.npm_execpath, 'run', 'test', '--workspace', 'frontend']],
  ['uv', ['run', 'pytest']],
  [process.execPath, ['node_modules/@playwright/test/cli.js', 'test']],
]

for (const [command, args] of suites) {
  const result = spawnSync(command, args, { stdio: 'inherit' })
  if (result.error) console.error(result.error.message)
  if (result.status !== 0) process.exitCode = 1
}
