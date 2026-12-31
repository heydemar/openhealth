import { execFileSync, spawnSync } from 'node:child_process'
import { lstatSync } from 'node:fs'
import { relative, resolve } from 'node:path'

const [command, ...paths] = process.argv.slice(2)
const commands = {
  lint: ['eslint/bin/eslint.js', '--no-warn-ignored'],
  'lint:fix': ['eslint/bin/eslint.js', '--no-warn-ignored', '--fix'],
  format: ['prettier/bin/prettier.cjs', '--write'],
  'format:check': ['prettier/bin/prettier.cjs', '--check'],
}
const [tool, ...flags] = commands[command]

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8' }).split('\0').filter(Boolean)
}

function changes() {
  const base = process.env.OPENHEALTH_PR_BASE
  if (base && !/^[a-f0-9]{40}$/.test(base)) throw Error('Ungültiger Basiscommit')
  // PRs check the merge result against its base. Locally include the index and new files.
  const refs = base ? [base, 'HEAD'] : ['HEAD']
  const tracked = git('diff', '--name-only', '-z', '--diff-filter=ACMRT', ...refs, '--')
  return base ? tracked : [...tracked, ...git('ls-files', '-z', '--others', '--exclude-standard')]
}

const candidates = paths.length
  ? paths.map((path) => relative(process.cwd(), path).replaceAll('\\', '/'))
  : changes()
const files = [...new Set(candidates)].filter((file) => {
  const source =
    /^(web|server|shared|scripts)\/.+\.(?:[cm]?[jt]s|[jt]sx)$/.test(file) ||
    /^[\w-]+\.config\.(ts|mjs)$/.test(file)
  if (paths.length && !source) throw Error('Keine Quelldatei im Prüfbereich: ' + file)
  return source && lstatSync(file, { throwIfNoEntry: paths.length > 0 })?.isFile()
})

if (!files.length) {
  console.log('Keine neuen oder geänderten Quelldateien.')
} else {
  const result = spawnSync(process.execPath, [resolve('node_modules', tool), ...flags, '--', ...files], {
    stdio: 'inherit',
  })
  if (result.error) throw result.error
  process.exitCode = result.status ?? 1
}
