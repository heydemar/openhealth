export const coveragePeriodMessage = 'Das Ende muss nach dem Beginn und in der Zukunft liegen.'

export function validCoveragePeriod(startsAt: string, endsAt: string) {
  const end = Date.parse(endsAt)
  return Date.parse(startsAt) < end && end > Date.now()
}
