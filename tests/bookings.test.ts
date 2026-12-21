import { beforeAll, describe, expect, it } from 'vitest';
import dotenv from 'dotenv';
import { pool } from '../server/db.js';
import { createBooking } from '../server/services/bookings.js';
import { createGiftCard } from '../server/services/giftCards.js';
import { addDays, aucklandToday } from '../server/services/time.js';

dotenv.config();

const hasDb = Boolean(process.env.DATABASE_URL);

describe.runIf(hasDb)('booking creation and double-booking prevention', () => {
  let tierId: number;
  const rentalDate = addDays(aucklandToday(), 3);

  beforeAll(async () => {
    const tier = await pool.query<{ id: number }>(
      `SELECT id FROM rental_tiers WHERE slug = '1hour' LIMIT 1`,
    );
    tierId = tier.rows[0]?.id;
    expect(tierId).toBeTruthy();
    await pool.query(`DELETE FROM bookings WHERE rental_date = $1 AND customer_email LIKE $2`, [
      rentalDate,
      '%@booking-test.example',
    ]);
  });

  it('creates a booking with bond and reference', async () => {
    const booking = await createBooking({
      tier_id: tierId,
      ski_count: 1,
      rider_count: 2,
      rental_date: rentalDate,
      start_time: '10:00',
      customer_name: 'Test Rider',
      customer_email: 'one@booking-test.example',
      customer_phone: '0210000001',
      now: new Date(`${addDays(rentalDate, -2)}T12:00:00+13:00`),
    });

    expect(String(booking.reference)).toMatch(/^AJSR-\d{8}-[A-Z0-9]{4}$/);
    expect(Number(booking.bond_nzd)).toBe(500);
    expect(Number(booking.total_nzd)).toBe(220);
  });

  it('applies gift card discount atomically', async () => {
    const card = await createGiftCard(
      {
        purchaser_name: 'Gifter',
        purchaser_email: 'gift@booking-test.example',
        amount_nzd: 50,
      },
      pool,
    );

    const booking = await createBooking({
      tier_id: tierId,
      ski_count: 1,
      rider_count: 1,
      rental_date: rentalDate,
      start_time: '11:00',
      customer_name: 'Gift User',
      customer_email: 'giftuser@booking-test.example',
      customer_phone: '0210000002',
      gift_card_code: card.code,
      now: new Date(`${addDays(rentalDate, -2)}T12:00:00+13:00`),
    });

    expect(Number(booking.discount_nzd)).toBe(50);
    expect(Number(booking.total_nzd)).toBe(170);

    const remaining = await pool.query(
      `SELECT remaining_balance_nzd::float8 AS bal, status FROM gift_cards WHERE code = $1`,
      [card.code],
    );
    expect(remaining.rows[0].bal).toBe(0);
    expect(remaining.rows[0].status).toBe('redeemed');
  });

  it('prevents overbooking the fleet on the same slot', async () => {
    const slotDate = addDays(aucklandToday(), 4);
    await pool.query(`DELETE FROM bookings WHERE rental_date = $1`, [slotDate]);

    // Fill fleet with 4 skis at 09:00
    await createBooking({
      tier_id: tierId,
      ski_count: 4,
      rider_count: 4,
      rental_date: slotDate,
      start_time: '09:00',
      customer_name: 'Full Fleet',
      customer_email: 'full@booking-test.example',
      customer_phone: '0210000003',
      now: new Date(`${addDays(slotDate, -2)}T12:00:00+13:00`),
    });

    await expect(
      createBooking({
        tier_id: tierId,
        ski_count: 1,
        rider_count: 1,
        rental_date: slotDate,
        start_time: '09:00',
        customer_name: 'Overflow',
        customer_email: 'overflow@booking-test.example',
        customer_phone: '0210000004',
        now: new Date(`${addDays(slotDate, -2)}T12:00:00+13:00`),
      }),
    ).rejects.toThrow(/no longer available/i);
  });
});
