import { z } from 'zod'
import { calendarDate } from './dates.js'

export const patientInput = z.strictObject({
  firstName: z.string().trim().min(1,'Bitte den Vornamen eingeben.').max(100,'Höchstens 100 Zeichen.'),
  lastName: z.string().trim().min(1,'Bitte den Nachnamen eingeben.').max(100,'Höchstens 100 Zeichen.'),
  birthDate: z.iso.date('Bitte ein gültiges Geburtsdatum eingeben.').refine(day => day >= '0001-01-01' && day <= calendarDate(), {
    error: 'Das Geburtsdatum ist ungültig oder liegt in der Zukunft.',
  }),
  phone: z.string().trim().max(80,'Höchstens 80 Zeichen.'),
  email: z.string().trim().max(254,'Höchstens 254 Zeichen.').email('Bitte eine gültige E-Mail-Adresse eingeben.').or(z.literal('')),
  address: z.string().trim().max(500,'Höchstens 500 Zeichen.'),
  insurance: z.string().trim().max(200,'Höchstens 200 Zeichen.'),
})
