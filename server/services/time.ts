import { TIMEZONE } from '../types.js';

/** Parse HH:MM or HH:MM:SS into minutes from midnight. */
export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

/** Format minutes from midnight as HH:MM. */
export function minutesToTime(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Today's calendar date in Pacific/Auckland as YYYY-MM-DD. */
export function aucklandToday(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/** Add calendar days to a YYYY-MM-DD string. */
export function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  utc.setUTCDate(utc.getUTCDate() + days);
  return utc.toISOString().slice(0, 10);
}

/** Earliest online-bookable date given cutoff days (1 = tomorrow). */
export function earliestBookableDate(
  cutoffDays: number,
  now = new Date(),
): string {
  return addDays(aucklandToday(now), Math.max(0, cutoffDays));
}

export function rangesOverlap(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number,
): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export function generateCandidateStarts(
  openMinutes: number,
  closeMinutes: number,
  durationMinutes: number,
  intervalMinutes: number,
): string[] {
  const starts: string[] = [];
  for (
    let start = openMinutes;
    start + durationMinutes <= closeMinutes;
    start += intervalMinutes
  ) {
    starts.push(minutesToTime(start));
  }
  return starts;
}
