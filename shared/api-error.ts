import type { DuplicateReview } from './records.js'
import type { Appointment, Patient } from './types.js'

export type RecordConflict =
  | { code: 'duplicate_patient', current: DuplicateReview }
  | { code: 'revision_conflict', current: Patient | Appointment }

export type ApiErrorDetails = RecordConflict
  | { code: 'conflict' }
  | { code: 'validation_error', fieldErrors?: Record<string, string> }

export type ApiErrorCode = ApiErrorDetails['code']
