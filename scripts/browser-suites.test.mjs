import assert from 'node:assert/strict'
import {test} from 'node:test'
import {browserFiles} from './browser-suites.mjs'

test('Browserdateien sind zugeordnet, Sonderumgebungen bleiben separat',()=>{
  const files=browserFiles()
  const subset=browserFiles(['calendar','team'])
  assert.deepEqual(subset,['scripts/calendar-browser.mjs','scripts/team-browser.mjs'])
  for (const file of subset) assert.ok(files.includes(file))
  for (const name of ['keycloak','pilot','design-system','hmv','dmp-demo']) {
    assert.ok(!files.includes('scripts/'+name+'-browser.mjs'))
    assert.throws(()=>browserFiles([name]),/Kein Standard-Browsertest/)
  }
})

test('Unbekannte und entfernte Browserdateien stoppen die Auswahl',()=>{
  assert.throws(()=>browserFiles([],['neu-browser.mjs']),/ohne Zuordnung: neu-browser.mjs/)
  assert.throws(()=>browserFiles([],[]),/Browser-Test fehlt/)
})
