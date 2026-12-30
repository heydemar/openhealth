// The full catalog test is opt-in via npm run test:hmv, even on a developer machine with a catalog.
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {test} from 'node:test'
import assert from 'node:assert/strict'

test('Muster 13 ohne Prüfbestand bleibt gesperrt',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'hmv-empty-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  process.env.HMV_DATA_DIR=dir
  process.env.SEED_DEMO='true'
  const {testServer}=await import('../server/testing.ts')
  const {url,login}=await testServer(t)
  const headers=await login()
  for(const action of ['install','activate']) {
    const res=await fetch(url+'/modules/hmv/'+action,{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:'{}'})
    assert.ok(res.ok)
  }
  assert.equal((await fetch(url+'/modules/hmv/catalog',{headers})).status,409)
})
