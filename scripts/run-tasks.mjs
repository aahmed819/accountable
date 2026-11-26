import { spawnSync } from 'node:child_process'

export function runTasks(tasks, label) {
  const failed = []
  for (const [name, command, args, options] of tasks) {
    console.log(`\n--- ${name} ---`)
    const result = spawnSync(command, args, { ...options, stdio: 'inherit' })
    if (result.error) console.error(result.error.message)
    if (result.signal) console.error(`Process stopped by ${result.signal}`)
    if (result.status !== 0) failed.push(name)
  }

  if (failed.length) {
    console.error(`\nFailed ${label}: ${failed.join(', ')}`)
    process.exitCode = 1
  } else {
    console.log(`\nAll ${label} passed.`)
  }
}
