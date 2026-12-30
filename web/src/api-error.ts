import type { ApiErrorCode } from '../../shared/api-error'
import type { DuplicateReview } from '../../shared/records'
import type { Appointment, Patient } from '../../shared/types'

type ErrorBody = {
  error?: string
  code?: ApiErrorCode
  current?: unknown
  fieldErrors?: Record<string, string>
}

export class ApiError extends Error {
  readonly code?: ApiErrorCode
  readonly current?: unknown
  readonly fieldErrors?: Record<string, string>

  constructor(message: string, readonly status: number, body?: ErrorBody) {
    super(message)
    this.code = body?.code
    this.current = body?.current
    if (this.code === 'validation_error' && (status === 400 || status === 422)) {
      this.fieldErrors = body?.fieldErrors
    }
  }

  get duplicateReview() {
    const review = this.current as DuplicateReview | undefined
    if (this.status === 409 && this.code === 'duplicate_patient' && review?.kind === 'duplicates'
      && Array.isArray(review.matches) && typeof review.token === 'string') return review
  }

  revisionFor(id: string) {
    const record = this.current as Patient | Appointment | undefined
    if (this.status === 409 && this.code === 'revision_conflict' && record?.id === id
      && Number.isInteger(record.revision)) return record
  }
}
