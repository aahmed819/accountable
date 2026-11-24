import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const children = []
let stopping = false

function stop(code) {
  if (stopping) return
  stopping = true
  process.exitCode = code
  for (const child of children) {
    if (child.stdin) child.stdin.end()
    else child.kill()
  }
}

function start(program, args, input) {
  const child = spawn(program, args, { cwd: root, stdio: [input, 'inherit', 'inherit'] })
  children.push(child)
  child.stdin?.on('error', () => {})
  child.on('error', (error) => {
    console.error(error.message)
    stop(1)
  })
  child.on('exit', (code) => stop(code || 1))
}

process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))

start('uv', ['run', '-m', 'backend.dev'], 'pipe')
start(process.execPath, ['node_modules/vite/bin/vite.js', 'frontend', '--config', 'frontend/vite.config.ts'], 'ignore')
