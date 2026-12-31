import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ApiError } from './src/api-error'

test('Nur der passende Konfliktcode öffnet den Vergleich oder die Dublettenprüfung', () => {
  const message = 'Testmeldung'
  const review = {kind:'duplicates', token:'Test', matches:[], total:1}
  const record = {id:'test-id', revision:2, firstName:'Beispiel'}
  const duplicate = new ApiError(message,409,{code:'duplicate_patient',current:review})
  const stale = new ApiError(message,409,{code:'revision_conflict',current:record})
  assert.equal(duplicate.duplicateReview,review)
  assert.equal(stale.revisionFor(record.id),record)
  assert.equal(stale.revisionFor('andere-id'),undefined)
  assert.equal(new ApiError(message,409,{code:'conflict',current:review}).duplicateReview,undefined)
  assert.equal(new ApiError(message,409,{code:'conflict',current:record}).revisionFor(record.id),undefined)
  assert.equal(new ApiError(message,409,{code:'revision_conflict'}).revisionFor(record.id),undefined)
  assert.equal(new ApiError(message,403,{code:'revision_conflict',current:record}).revisionFor(record.id),undefined)
})

test('Feldhinweise gehören nur zu Eingabefehlern', () => {
  const fieldErrors = {phone:'Testhinweis'}
  for (const status of [400,422]) {
    const invalid = new ApiError('Testmeldung',status,{code:'validation_error',fieldErrors})
    assert.deepEqual(invalid.fieldErrors,fieldErrors)
    assert.equal(invalid.duplicateReview,undefined)
    assert.equal(invalid.revisionFor('test-id'),undefined)
  }
  assert.equal(new ApiError('Testmeldung',409,{code:'conflict',fieldErrors}).fieldErrors,undefined)
  assert.equal(new ApiError('Testmeldung',400).fieldErrors,undefined)
})
