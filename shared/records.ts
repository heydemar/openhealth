import { uniqueBerlinInstant } from './practice-time.js'
export { berlinTime } from './practice-time.js'
import type {PatientSummary} from './types.js'

export interface DuplicateReview {
  kind:'duplicates'
  token:string
  matches:PatientSummary[]
  total:number
}
export interface PatientLink {
  id:string
  primaryId:string
  other:PatientSummary
  createdBy:string
  createdAt:string
  reason:string
  removedAt:string|null
  removedBy:string|null
  removalReason?:string
}

export type ReviewItem = {key:string, label:string, detail:string, requires?:string[]}

// Prerequisites always appear first in the review. Apply the same exclusions
// to the visible selection and to the final, server-validated archive.
export function omittedItems(items:ReviewItem[],excluded:string[]) {
  const hidden=new Set(excluded)
  for(const item of items) if(item.requires?.some(key=>hidden.has(key))) hidden.add(item.key)
  return [...hidden]
}
export type CopyPreview = {token:string, patient:PatientSummary, items:ReviewItem[]}

export function fromBerlin(wall:string) {
  const value = uniqueBerlinInstant(wall)
  if (!value) throw new Error('Bitte eine eindeutige Behandlungszeit außerhalb der Zeitumstellung wählen.')
  return value
}
