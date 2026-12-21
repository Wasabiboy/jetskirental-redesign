import type { DbClient } from '../db.js';
import { query } from '../db.js';
import type { TimeSlot } from '../types.js';
import { getSettings } from './settings.js';
import {
  earliestBookableDate,
  generateCandidateStarts,
  minutesToTime,
  rangesOverlap,
  timeToMinutes,
} from './time.js';

export interface ExistingBookingWindow {
  start_time: string;
  end_time: string;
  ski_count: number;
}

export function computeAvailableSlots(opts: {
  open: string;
  close: string;
  durationMinutes: number;
  intervalMinutes: number;
  fleetCount: number;
  existing: ExistingBookingWindow[];
  skiCountRequested: number;
}): TimeSlot[] {
  const openM = timeToMinutes(opts.open);
  const closeM = timeToMinutes(opts.close);
  const starts = generateCandidateStarts(
    openM,
    closeM,
    opts.durationMinutes,
    opts.intervalMinutes,
  );

  return starts
    .map((start) => {
      const startM = timeToMinutes(start);
      const endM = startM + opts.durationMinutes;
      const end = minutesToTime(endM);

      let used = 0;
      for (const booking of opts.existing) {
        const bStart = timeToMinutes(String(booking.start_time).slice(0, 5));
        const bEnd = timeToMinutes(String(booking.end_time).slice(0, 5));
        if (rangesOverlap(startM, endM, bStart, bEnd)) {
          used += Number(booking.ski_count);
        }
      }

      const available = Math.max(0, opts.fleetCount - used);
      return {
        start_time: start,
        end_time: end,
        available_skis: available,
      };
    })
    .filter((slot) => slot.available_skis >= opts.skiCountRequested);
}

export async function getFleetCount(client?: DbClient): Promise<number> {
  const settings = await getSettings(client);
  const active = await query<{ count: number }>(
    'SELECT COUNT(*)::int AS count FROM fleet_skis WHERE is_active = TRUE',
    [],
    client,
  );
  const fromFleet = active.rows[0]?.count ?? 0;
  return fromFleet > 0 ? fromFleet : settings.active_fleet_count;
}

export async function isBlackoutDate(
  date: string,
  client?: DbClient,
): Promise<boolean> {
  const result = await query(
    'SELECT 1 FROM blackout_dates WHERE blackout_date = $1',
    [date],
    client,
  );
  return (result.rowCount ?? 0) > 0;
}

export async function getExistingBookingsForDate(
  date: string,
  client?: DbClient,
  excludeReference?: string,
): Promise<ExistingBookingWindow[]> {
  const params: unknown[] = [date];
  let sql = `
    SELECT start_time::text, end_time::text, ski_count
    FROM bookings
    WHERE rental_date = $1
      AND status <> 'cancelled'
  `;
  if (excludeReference) {
    params.push(excludeReference);
    sql += ` AND reference <> $${params.length}`;
  }
  const result = await query<ExistingBookingWindow>(sql, params, client);
  return result.rows;
}

export async function getAvailability(opts: {
  date: string;
  durationMinutes: number;
  skiCount: number;
  now?: Date;
  client?: DbClient;
}): Promise<{
  date: string;
  blackout: boolean;
  cutoff_blocked: boolean;
  earliest_bookable_date: string;
  slots: TimeSlot[];
  note?: string;
}> {
  const settings = await getSettings(opts.client);
  const earliest = earliestBookableDate(
    settings.online_cutoff_days,
    opts.now ?? new Date(),
  );

  if (opts.date < earliest) {
    return {
      date: opts.date,
      blackout: false,
      cutoff_blocked: true,
      earliest_bookable_date: earliest,
      slots: [],
      note: `Online booking closes ${settings.online_cutoff_days} day(s) before the hire. Call ${settings.phone} for same-day availability.`,
    };
  }

  if (await isBlackoutDate(opts.date, opts.client)) {
    return {
      date: opts.date,
      blackout: true,
      cutoff_blocked: false,
      earliest_bookable_date: earliest,
      slots: [],
      note: 'This date is closed (weather hold or operator blackout).',
    };
  }

  const fleetCount = await getFleetCount(opts.client);
  const existing = await getExistingBookingsForDate(opts.date, opts.client);
  const slots = computeAvailableSlots({
    open: settings.operating_hours_start,
    close: settings.operating_hours_end,
    durationMinutes: opts.durationMinutes,
    intervalMinutes: settings.slot_interval_minutes,
    fleetCount,
    existing,
    skiCountRequested: opts.skiCount,
  });

  return {
    date: opts.date,
    blackout: false,
    cutoff_blocked: false,
    earliest_bookable_date: earliest,
    slots,
    note:
      slots.length === 0
        ? `No start times left for this duration. Call ${settings.phone} for options.`
        : undefined,
  };
}
