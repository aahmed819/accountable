import { execFileSync, spawnSync } from 'node:child_process'
import { copyFileSync, lstatSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { runTasks } from './run-tasks.mjs'

if (spawnSync('gitleaks', ['version'], { stdio: 'ignore' }).error?.code === 'ENOENT') {
  console.error('Install Gitleaks and add it to PATH. On macOS, run brew install gitleaks.')
  process.exit(1)
}

const files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'])
  .toString().split('\0').filter(Boolean)

const snapshot = mkdtempSync(join(tmpdir(), 'accountable-gitleaks-'))
try {
  // Git supplies tracked and unignored files, leaving local .env files out of the scan.
  for (const path of files) {
    if (['.env', '.env.local', '.env.production'].includes(basename(path))) {
      throw new Error(`Local environment file is in Git's scan set: ${path}`)
    }
    if (!lstatSync(path, { throwIfNoEntry: false })?.isFile()) continue
    const target = join(snapshot, path)
    mkdirSync(dirname(target), { recursive: true })
    copyFileSync(path, target)
  }

  const flags = [
    '--redact=100', '--no-banner', '--no-color', '--ignore-gitleaks-allow',
    '--report-path=-', '--report-format=template', '--report-template', resolve('scripts/gitleaks-report.tmpl'),
  ]
  // Keep report paths relative to the repo and resolve config paths before changing directory.
  const workingTreeFlags = ['--gitleaks-ignore-path', process.cwd()]
  if (process.env.GITLEAKS_CONFIG) {
    workingTreeFlags.push('--config', resolve(process.env.GITLEAKS_CONFIG))
  }
  runTasks([
    ['Git history', 'gitleaks', ['git', ...flags, '--log-opts=--all', '.']],
    ['Staged changes', 'gitleaks', ['git', ...flags, '--pre-commit', '--staged', '.']],
    ['Working tree', 'gitleaks', ['dir', ...flags, ...workingTreeFlags, '.'], { cwd: snapshot }],
  ], 'secret scans')
} finally {
  rmSync(snapshot, { recursive: true, force: true })
}
