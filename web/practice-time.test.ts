import assert from 'node:assert/strict'
import { test } from 'node:test'
import { berlinTime, fromBerlin } from '../shared/records'
import { instant, wall } from '../shared/household-rules'
import { grantForm } from './src/coverage-form'

const patient = {id:'12345678-1234-4321-8123-123456789012',firstName:'Eva',lastName:'Zeitprobe',birthDate:'2000-01-01'}
const grant = (starts:string, ends = '2026-12-31T12:00') => grantForm.safeParse({patient, starts, ends})

test('Praxiszeit bleibt auf Geräten in anderen Zeitzonen dieselbe', t => {
  t.mock.method(Date,'now',()=>Date.parse('2025-12-31T10:00:00Z'))
  const previous = process.env.TZ
  t.after(() => {
    if (previous === undefined) delete process.env.TZ
    else process.env.TZ = previous
  })
  for (const zone of ['Europe/Berlin','America/Los_Angeles','Asia/Tokyo']) {
    process.env.TZ = zone
    for (const [local,utc] of [
      ['2026-01-15T00:15','2026-01-14T23:15:00.000Z'],
      ['2026-07-15T10:00','2026-07-15T08:00:00.000Z'],
      ['2026-03-29T01:59','2026-03-29T00:59:00.000Z'],
      ['2026-03-29T03:00','2026-03-29T01:00:00.000Z'],
      ['2026-10-25T01:59','2026-10-24T23:59:00.000Z'],
      ['2026-10-25T03:00','2026-10-25T02:00:00.000Z'],
    ]) {
      const [day,time] = local.split('T')
      assert.equal(berlinTime(utc),local)
      assert.equal(fromBerlin(local),utc)
      assert.equal(instant({day,time}),utc)
      assert.deepEqual(wall(utc),{day,time})
      assert.equal(grant(local).data?.startsAt,utc)
    }
    for (const day of ['2026-03-29','2026-10-25']) {
      const local = day + 'T02:15'
      assert.throws(()=>fromBerlin(local),/eindeutige Behandlungszeit/)
      assert.throws(()=>instant({day,time:'02:15'}),/Zeitumstellung unklar/)
      const result = grant(local)
      assert.equal(result.success,false)
      assert.match(result.error.issues[0].message,/eindeutige Uhrzeit/)
    }
  }
})

test('Zeitraum und Datumsgrenzen bleiben vom jeweiligen Ablauf abhängig', t => {
  t.mock.method(Date,'now',()=>Date.parse('2026-01-01T10:00:00Z'))
  assert.throws(()=>instant({day:'1969-12-31',time:'23:55'}),/1970 bis 9998/)
  assert.throws(()=>instant({day:'9999-01-01',time:'00:00'}),/1970 bis 9998/)
  assert.equal(fromBerlin('1969-12-31T23:55'),'1969-12-31T22:55:00.000Z')
  assert.throws(()=>fromBerlin('2026-02-30T12:00'),/Behandlungszeit/)
  assert.equal(grant('2025-12-20T09:00','2025-12-20T10:00').success,false)
  assert.equal(grant('2026-05-01T09:00','2026-05-01T09:00').success,false)
  const result = grant('2026-03-29T01:30','2026-03-29T03:30')
  assert.deepEqual(result.data,{patientId:patient.id, startsAt:'2026-03-29T00:30:00.000Z', endsAt:'2026-03-29T01:30:00.000Z'})
})
