import { describe, expect, it } from 'vitest';
import { computeAvailableSlots } from '../server/services/availability.js';
import {
  addDays,
  earliestBookableDate,
  generateCandidateStarts,
  rangesOverlap,
  timeToMinutes,
} from '../server/services/time.js';

describe('time helpers', () => {
  it('converts HH:MM to minutes', () => {
    expect(timeToMinutes('08:30')).toBe(510);
    expect(timeToMinutes('18:00')).toBe(1080);
  });

  it('detects overlapping ranges', () => {
    expect(rangesOverlap(540, 660, 600, 720)).toBe(true);
    expect(rangesOverlap(540, 600, 600, 720)).toBe(false);
  });

  it('generates candidate starts within operating hours', () => {
    const starts = generateCandidateStarts(510, 1080, 120, 30);
    expect(starts[0]).toBe('08:30');
    expect(starts.at(-1)).toBe('16:00'); // 16:00 + 120 = 18:00
    expect(starts).not.toContain('16:30');
  });

  it('computes earliest bookable date from cutoff', () => {
    const now = new Date('2026-12-21T10:00:00+13:00');
    expect(earliestBookableDate(1, now)).toBe(addDays('2026-12-21', 1));
  });
});

describe('computeAvailableSlots', () => {
  it('returns all slots when fleet is free', () => {
    const slots = computeAvailableSlots({
      open: '08:30',
      close: '18:00',
      durationMinutes: 60,
      intervalMinutes: 30,
      fleetCount: 4,
      existing: [],
      skiCountRequested: 1,
    });
    expect(slots.length).toBeGreaterThan(10);
    expect(slots.every((s) => s.available_skis === 4)).toBe(true);
  });

  it('reduces capacity for overlapping bookings', () => {
    const slots = computeAvailableSlots({
      open: '08:30',
      close: '12:00',
      durationMinutes: 60,
      intervalMinutes: 30,
      fleetCount: 4,
      existing: [{ start_time: '09:00', end_time: '10:00', ski_count: 3 }],
      skiCountRequested: 1,
    });
    const nine = slots.find((s) => s.start_time === '09:00');
    expect(nine?.available_skis).toBe(1);
    const eightThirty = slots.find((s) => s.start_time === '08:30');
    // 08:30-09:30 overlaps 09:00-10:00
    expect(eightThirty?.available_skis).toBe(1);
  });

  it('hides slots that cannot fit requested ski count', () => {
    const slots = computeAvailableSlots({
      open: '09:00',
      close: '11:00',
      durationMinutes: 60,
      intervalMinutes: 30,
      fleetCount: 4,
      existing: [{ start_time: '09:00', end_time: '10:00', ski_count: 4 }],
      skiCountRequested: 2,
    });
    expect(slots.find((s) => s.start_time === '09:00')).toBeUndefined();
  });
});
