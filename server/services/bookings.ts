import type { PoolClient } from 'pg';
import { query, withTransaction } from '../db.js';
import type { BookingExtraLine } from '../types.js';
import { getAvailability, getFleetCount } from './availability.js';
import { uniqueBookingReference } from './codes.js';
import { redeemGiftCard, validateGiftCard } from './giftCards.js';
import { getSettings } from './settings.js';
import { minutesToTime, timeToMinutes } from './time.js';

export interface CreateBookingInput {
  tier_id: number;
  ski_count: number;
  rider_count: number;
  rental_date: string;
  start_time: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  extras?: Array<{ slug: string; quantity: number }>;
  gift_card_code?: string | null;
  notes?: string | null;
  source?: string;
  status?: string;
  payment_status?: string;
  now?: Date;
}

export async function createBooking(input: CreateBookingInput) {
  return withTransaction(async (client) => {
    // Serialize capacity checks for the rental date.
    await client.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [
      `booking:${input.rental_date}`,
    ]);

    const settings = await getSettings(client);
    const tierResult = await query<{
      id: number;
      label: string;
      duration_minutes: number;
      price_nzd: string;
      max_riders: number;
      is_active: boolean;
    }>(
      `SELECT * FROM rental_tiers WHERE id = $1`,
      [input.tier_id],
      client,
    );
    const tier = tierResult.rows[0];
    if (!tier || !tier.is_active) {
      throw Object.assign(new Error('Rental tier not found'), { status: 400 });
    }

    if (input.ski_count < 1) {
      throw Object.assign(new Error('At least one ski is required'), { status: 400 });
    }
    if (input.rider_count < 1) {
      throw Object.assign(new Error('At least one rider is required'), { status: 400 });
    }
    if (input.rider_count > tier.max_riders * input.ski_count) {
      throw Object.assign(
        new Error(`Maximum ${tier.max_riders} riders per ski`),
        { status: 400 },
      );
    }

    const start = input.start_time.slice(0, 5);
    const end = minutesToTime(timeToMinutes(start) + tier.duration_minutes);

    const availability = await getAvailability({
      date: input.rental_date,
      durationMinutes: tier.duration_minutes,
      skiCount: input.ski_count,
      now: input.now,
      client,
    });

    if (availability.cutoff_blocked) {
      throw Object.assign(new Error(availability.note || 'Date not bookable online'), {
        status: 400,
      });
    }
    if (availability.blackout) {
      throw Object.assign(new Error(availability.note || 'Date is blacked out'), {
        status: 400,
      });
    }

    const slot = availability.slots.find((s) => s.start_time === start);
    if (!slot || slot.available_skis < input.ski_count) {
      throw Object.assign(
        new Error('Selected start time is no longer available'),
        { status: 409 },
      );
    }

    const fleetCount = await getFleetCount(client);
    if (input.ski_count > fleetCount) {
      throw Object.assign(new Error('Requested ski count exceeds fleet size'), {
        status: 400,
      });
    }

    const extrasLines = await buildExtrasLines(input.extras ?? [], client);
    const hireSubtotal = Number(tier.price_nzd) * input.ski_count;
    const extrasSubtotal = extrasLines.reduce((sum, line) => sum + line.line_total_nzd, 0);
    const subtotal = Number((hireSubtotal + extrasSubtotal).toFixed(2));

    let discount = 0;
    let giftCardCode: string | null = null;
    if (input.gift_card_code?.trim()) {
      const validation = await validateGiftCard(input.gift_card_code, client);
      if (!validation.valid || !validation.code) {
        throw Object.assign(new Error(validation.reason || 'Invalid gift card'), {
          status: 400,
        });
      }
      const redeemed = await redeemGiftCard(validation.code, subtotal, client);
      discount = redeemed.applied;
      giftCardCode = redeemed.code;
    }

    const total = Number(Math.max(0, subtotal - discount).toFixed(2));
    const bond = Number((settings.bond_per_ski_nzd * input.ski_count).toFixed(2));
    const reference = await uniqueBookingReference(input.rental_date, client);

    const inserted = await query(
      `INSERT INTO bookings (
        reference, customer_name, customer_email, customer_phone,
        rental_date, start_time, end_time, duration_minutes, tier_id,
        ski_count, rider_count, extras, subtotal_nzd, discount_nzd,
        gift_card_code, total_nzd, bond_nzd, status, payment_status, notes, source
      ) VALUES (
        $1,$2,$3,$4,$5,$6::time,$7::time,$8,$9,$10,$11,$12::jsonb,$13,$14,$15,$16,$17,$18,$19,$20,$21
      ) RETURNING *`,
      [
        reference,
        input.customer_name.trim(),
        input.customer_email.trim().toLowerCase(),
        input.customer_phone.trim(),
        input.rental_date,
        start,
        end,
        tier.duration_minutes,
        tier.id,
        input.ski_count,
        input.rider_count,
        JSON.stringify(extrasLines),
        subtotal,
        discount,
        giftCardCode,
        total,
        bond,
        input.status ?? 'confirmed',
        input.payment_status ?? 'unpaid',
        input.notes?.trim() || null,
        input.source ?? 'online',
      ],
      client,
    );

    return inserted.rows[0];
  });
}

async function buildExtrasLines(
  items: Array<{ slug: string; quantity: number }>,
  client: PoolClient,
): Promise<BookingExtraLine[]> {
  if (!items.length) return [];
  const lines: BookingExtraLine[] = [];
  for (const item of items) {
    if (!item.quantity || item.quantity < 1) continue;
    const result = await query<{
      slug: string;
      name: string;
      price_nzd: string;
      price_unit: 'hire' | 'hour';
      is_active: boolean;
    }>(`SELECT * FROM extras WHERE slug = $1`, [item.slug], client);
    const extra = result.rows[0];
    if (!extra || !extra.is_active) {
      throw Object.assign(new Error(`Unknown extra: ${item.slug}`), { status: 400 });
    }
    const unit = Number(extra.price_nzd);
    lines.push({
      slug: extra.slug,
      name: extra.name,
      quantity: item.quantity,
      unit_price_nzd: unit,
      line_total_nzd: Number((unit * item.quantity).toFixed(2)),
      price_unit: extra.price_unit,
    });
  }
  return lines;
}

export async function getBookingByReference(
  reference: string,
  email?: string,
) {
  const params: unknown[] = [reference.trim().toUpperCase()];
  let sql = `
    SELECT b.*, t.label AS tier_label
    FROM bookings b
    JOIN rental_tiers t ON t.id = b.tier_id
    WHERE UPPER(b.reference) = $1
  `;
  if (email) {
    params.push(email.trim().toLowerCase());
    sql += ` AND LOWER(b.customer_email) = $2`;
  }
  const result = await query(sql, params);
  return result.rows[0] ?? null;
}
