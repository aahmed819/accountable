import { runTasks } from './run-tasks.mjs'

const npm = process.env.npm_execpath
const frontend = ['run', '--workspace', 'frontend']
const test = [npm, 'test']
if (process.argv.includes('--quick')) test.push('--', '--unit')

runTasks([
  ['Frontend format (Prettier)', process.execPath, [npm, ...frontend, 'format:check']],
  ['Frontend lint (ESLint)', process.execPath, [npm, ...frontend, 'lint']],
  ['Backend format (Ruff)', 'uv', ['run', 'ruff', 'format', '--check', 'backend']],
  ['Backend lint (Ruff)', 'uv', ['run', 'ruff', 'check', 'backend']],
  ['Frontend types (tsc)', process.execPath, [npm, ...frontend, 'typecheck']],
  ['Backend types (ty)', 'uv', ['run', 'ty', 'check', 'backend']],
  ['Secrets (Gitleaks)', process.execPath, ['scripts/check-secrets.mjs']],
  ['Tests and unit coverage', process.execPath, test],
], 'checks')
