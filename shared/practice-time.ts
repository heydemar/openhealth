// SPDX-License-Identifier: AGPL-3.0-only
// Wall clock values are Berlin minutes, including when the device is travelling.
const formatter = new Intl.DateTimeFormat('sv-SE', {
  timeZone:'Europe/Berlin', hourCycle:'h23',
  year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit',
})

export function berlinTime(instant: Date | string) {
  const parts = formatter.formatToParts(typeof instant === 'string' ? new Date(instant) : instant)
  const {year, month, day, hour, minute} = Object.fromEntries(parts.map(part => [part.type, part.value]))
  return year.padStart(4,'0') + '-' + month + '-' + day + 'T' + hour + ':' + minute
}

// Only accept a single round trip. A spring gap gives zero matches, a fall overlap two.
export function uniqueBerlinInstant(wall: string): string | undefined {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(wall)) return
  const candidates = ['+01:00','+02:00'].map(offset => new Date(wall + offset))
    .filter(date => Number.isFinite(date.getTime()) && berlinTime(date) === wall)
  return candidates.length === 1 ? candidates[0].toISOString() : undefined
}
