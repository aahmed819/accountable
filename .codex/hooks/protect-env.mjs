import { readFileSync } from 'node:fs'

const { tool_name, tool_input } = JSON.parse(readFileSync(0, 'utf8'))
const command = tool_input?.command ?? ''
const envFile = /^\.env(?:\.local|\.production)?$/
const envInShell = /(?<![\w.-])\.env(?:\.local|\.production)?(?![\w.-])/
const patchPaths = /^\*\*\* (?:Add File|Update File|Delete File|Move to): (.+)$/gm

const blocked = tool_name === 'apply_patch'
  ? Array.from(command.matchAll(patchPaths), ([, path]) => path.trim().split(/[/\\]/).at(-1))
    .some((name) => envFile.test(name))
  : tool_name === 'Bash' && envInShell.test(command)

if (blocked) {
  console.log(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason: 'Environment files are protected. Edit them by hand.',
    },
  }))
}
