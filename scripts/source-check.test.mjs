import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { test } from 'node:test'

test('Quellprüfung trennt lokale Änderungen, PR-Differenz und generierte Dateien', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'openhealth-quality-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const env = { ...process.env }
  delete env.OPENHEALTH_PR_BASE
  // Use only the disposable index, even when running from a local Git hook.
  for (const key of ['GIT_INDEX_FILE', 'GIT_DIR', 'GIT_WORK_TREE']) delete env[key]
  const git = (...args) => execFileSync('git', args, { cwd, env, encoding: 'utf8' }).trim()
  const write = (file, text) => {
    mkdirSync(dirname(join(cwd, file)), { recursive: true })
    writeFileSync(join(cwd, file), text)
  }
  function check(command, status, base) {
    const result = spawnSync(process.execPath, [resolve('scripts/source-check.mjs'), command], {
      cwd,
      env: base ? { ...env, OPENHEALTH_PR_BASE: base } : env,
      encoding: 'utf8',
    })
    const log = result.stdout + result.stderr
    assert.equal(result.status, status, log)
    return log
  }
  for (const file of ['eslint.config.mjs', '.prettierrc.json', '.prettierignore']) {
    copyFileSync(file, join(cwd, file))
  }
  git('init', '--quiet')
  git('config', 'user.name', 'Test')
  git('config', 'user.email', 'test@example.invalid')
  git('config', 'commit.gpgSign', 'false')
  git('config', 'core.hooksPath', join(cwd, 'no-hooks'))
  write('shared/old.ts', 'const legacy:any=0')
  write('server/deleted.ts', 'const removed:any=1')
  write('server/test.ts', 'export const x = true\n')
  git('add', '.')
  git('commit', '-qm', 'base')
  const base = git('rev-parse', 'HEAD')
  symlinkSync(resolve('node_modules'), join(cwd, 'node_modules'), 'junction')
  write('.gitignore', 'node_modules/\n')
  rmSync(join(cwd, 'server/deleted.ts'))
  write('server/test.ts', 'export function ok(x:boolean){if(!!x) return true}')
  git('add', '-u')
  write('shared/changed file.ts', 'export const answer:any=42')
  write('web/Example.tsx', 'export function Example(){if(ok) useState(0);return <img src="test"/>}')
  for (const file of ['shared/generated/test.ts', 'web/dist/test.js', 'server/api.generated.ts']) {
    write(file, 'invalid source !')
  }
  const lint = check('lint', 1)
  assert.match(lint, /react-hooks\/rules-of-hooks/)
  assert.match(lint, /jsx-a11y\/alt-text/)
  assert.match(lint, /@typescript-eslint\/no-explicit-any/)
  assert.match(check('format:check', 1), /changed file\.ts/)
  write('web/Example.tsx', 'export function Example(){return <img alt="Beispiel" src="test"/>}')
  write('shared/changed file.ts', 'export const answer=42')
  check('lint:fix', 0)
  assert.doesNotMatch(readFileSync(join(cwd, 'server/test.ts'), 'utf8'), /!!/)
  git('add', '.')
  git('commit', '-qm', 'changes')
  check('format:check', 0)
  assert.match(check('format:check', 1, base), /Example\.tsx/)
  check('format', 0, base)
  check('format:check', 0)
  check('lint', 0, base)
  assert.equal(readFileSync(join(cwd, 'shared/old.ts'), 'utf8'), 'const legacy:any=0')
})
