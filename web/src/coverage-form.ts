import { z } from 'zod'
import { uniqueBerlinInstant } from '../../shared/practice-time'
import { validCoveragePeriod, coveragePeriodMessage } from '../../shared/coverage'

const instant = z.string().transform((wall, ctx) => {
  const iso = uniqueBerlinInstant(wall)
  if (iso) return iso
  ctx.addIssue({code:'custom', message:'Bitte eine eindeutige Uhrzeit außerhalb der Zeitumstellung wählen.'})
  return z.NEVER
})

export const grantForm = z.object({
  patient: z.object({
    id:z.uuid(), firstName:z.string(), lastName:z.string(), birthDate:z.string(),
  }).nullable().transform((patient, ctx) => {
    if (patient) return patient.id
    ctx.addIssue({code:'custom', message:'Bitte einen Patienten auswählen.'})
    return z.NEVER
  }),
  starts: instant,
  ends: instant,
}).refine(({starts, ends}) => validCoveragePeriod(starts, ends), {
  path:['ends'], message:coveragePeriodMessage,
}).transform(({patient, starts, ends}) => ({patientId:patient, startsAt:starts, endsAt:ends}))
