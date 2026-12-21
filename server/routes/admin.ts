import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import {
  checkAdminPassword,
  clearAdminCookie,
  createAdminToken,
  requireAdmin,
  setAdminCookie,
} from '../middleware/auth.js';
import { createBooking } from '../services/bookings.js';
import { createGiftCard } from '../services/giftCards.js';
import { pool } from '../db.js';
import { setSetting } from '../services/settings.js';
import { addDays, aucklandToday } from '../services/time.js';

export const adminRouter = Router();

adminRouter.post('/admin/login', (req, res) => {
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!checkAdminPassword(password)) {
    res.status(401).json({ error: 'Invalid password' });
    return;
  }
  const token = createAdminToken();
  setAdminCookie(res, token);
  res.json({ ok: true, token });
});

adminRouter.post('/admin/logout', (_req, res) => {
  clearAdminCookie(res);
  res.json({ ok: true });
});

adminRouter.get('/admin/me', requireAdmin, (_req, res) => {
  res.json({ ok: true, role: 'admin' });
});

adminRouter.use('/admin', requireAdmin);

adminRouter.get('/admin/bookings', async (req, res, next) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const from = typeof req.query.from === 'string' ? req.query.from : aucklandToday();
    const to =
      typeof req.query.to === 'string' ? req.query.to : addDays(aucklandToday(), 30);
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    const params: unknown[] = [from, to];
    let sql = `
      SELECT b.*, t.label AS tier_label
      FROM bookings b
      JOIN rental_tiers t ON t.id = b.tier_id
      WHERE b.rental_date BETWEEN $1 AND $2
    `;
    if (status) {
      params.push(status);
      sql += ` AND b.status = $${params.length}`;
    }
    if (q) {
      params.push(`%${q}%`);
      sql += ` AND (
        b.reference ILIKE $${params.length}
        OR b.customer_name ILIKE $${params.length}
        OR b.customer_email ILIKE $${params.length}
        OR b.customer_phone ILIKE $${params.length}
      )`;
    }
    sql += ' ORDER BY b.rental_date ASC, b.start_time ASC';

    const result = await query(sql, params);
    res.json({ bookings: result.rows });
  } catch (err) {
    next(err);
  }
});

const updateBookingSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'completed', 'cancelled']).optional(),
  payment_status: z.enum(['unpaid', 'deposit_paid', 'paid', 'refunded']).optional(),
  notes: z.string().max(2000).optional().nullable(),
});

adminRouter.patch('/admin/bookings/:id', async (req, res, next) => {
  try {
    const parsed = updateBookingSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid update', details: parsed.error.flatten() });
      return;
    }
    const fields: string[] = [];
    const params: unknown[] = [];
    for (const [key, value] of Object.entries(parsed.data)) {
      params.push(value);
      fields.push(`${key} = $${params.length}`);
    }
    if (!fields.length) {
      res.status(400).json({ error: 'No fields to update' });
      return;
    }
    params.push(req.params.id);
    const result = await query(
      `UPDATE bookings SET ${fields.join(', ')}, updated_at = NOW()
       WHERE id = $${params.length}
       RETURNING *`,
      params,
    );
    if (!result.rows[0]) {
      res.status(404).json({ error: 'Booking not found' });
      return;
    }
    res.json({ booking: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

const walkInSchema = z.object({
  tier_id: z.number().int().positive(),
  ski_count: z.number().int().min(1).max(4),
  rider_count: z.number().int().min(1).max(12),
  rental_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  start_time: z.string().regex(/^\d{2}:\d{2}/),
  customer_name: z.string().min(2).max(120),
  customer_email: z.string().email().max(200),
  customer_phone: z.string().min(6).max(40),
  extras: z
    .array(z.object({ slug: z.string(), quantity: z.number().int().min(1).max(20) }))
    .optional()
    .default([]),
  notes: z.string().max(2000).optional().nullable(),
  payment_status: z.enum(['unpaid', 'deposit_paid', 'paid', 'refunded']).optional(),
  status: z.enum(['pending', 'confirmed', 'completed', 'cancelled']).optional(),
});

adminRouter.post('/admin/bookings', async (req, res, next) => {
  try {
    const parsed = walkInSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid booking', details: parsed.error.flatten() });
      return;
    }
    // Walk-in / phone bookings bypass the online cutoff by setting now far in the past relative to cutoff check —
    // instead we pass a synthetic "now" of rental_date - 2 days.
    const fakeNow = new Date(`${parsed.data.rental_date}T00:00:00+13:00`);
    fakeNow.setDate(fakeNow.getDate() - 2);

    const booking = await createBooking({
      ...parsed.data,
      source: 'admin',
      status: parsed.data.status ?? 'confirmed',
      payment_status: parsed.data.payment_status ?? 'unpaid',
      now: fakeNow,
    });
    res.status(201).json({ booking });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/admin/tiers', async (_req, res, next) => {
  try {
    const result = await query(
      `SELECT id, slug, label, duration_minutes, price_nzd::float8 AS price_nzd,
              max_riders, is_best_value, is_active, sort_order
       FROM rental_tiers ORDER BY sort_order ASC`,
    );
    res.json({ tiers: result.rows });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/admin/tiers/:id', async (req, res, next) => {
  try {
    const schema = z.object({
      label: z.string().optional(),
      price_nzd: z.number().min(0).optional(),
      is_best_value: z.boolean().optional(),
      is_active: z.boolean().optional(),
      sort_order: z.number().int().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid tier update' });
      return;
    }
    const fields: string[] = [];
    const params: unknown[] = [];
    for (const [key, value] of Object.entries(parsed.data)) {
      params.push(value);
      fields.push(`${key} = $${params.length}`);
    }
    if (!fields.length) {
      res.status(400).json({ error: 'No fields' });
      return;
    }
    params.push(req.params.id);
    const result = await query(
      `UPDATE rental_tiers SET ${fields.join(', ')}, updated_at = NOW()
       WHERE id = $${params.length} RETURNING *`,
      params,
    );
    res.json({ tier: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/admin/extras', async (_req, res, next) => {
  try {
    const result = await query(`SELECT * FROM extras ORDER BY sort_order ASC`);
    res.json({ extras: result.rows });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/admin/extras/:id', async (req, res, next) => {
  try {
    const schema = z.object({
      name: z.string().optional(),
      price_nzd: z.number().min(0).optional(),
      is_active: z.boolean().optional(),
      sort_order: z.number().int().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid extra update' });
      return;
    }
    const fields: string[] = [];
    const params: unknown[] = [];
    for (const [key, value] of Object.entries(parsed.data)) {
      params.push(value);
      fields.push(`${key} = $${params.length}`);
    }
    params.push(req.params.id);
    const result = await query(
      `UPDATE extras SET ${fields.join(', ')}, updated_at = NOW()
       WHERE id = $${params.length} RETURNING *`,
      params,
    );
    res.json({ extra: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/admin/fleet', async (_req, res, next) => {
  try {
    const result = await query(`SELECT * FROM fleet_skis ORDER BY id ASC`);
    res.json({ fleet: result.rows });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/admin/fleet', async (req, res, next) => {
  try {
    const schema = z.object({
      name: z.string().min(1),
      model: z.string().optional().default('Yamaha'),
      is_active: z.boolean().optional().default(true),
      notes: z.string().optional().nullable(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid ski' });
      return;
    }
    const result = await query(
      `INSERT INTO fleet_skis (name, model, is_active, notes)
       VALUES ($1,$2,$3,$4) RETURNING *`,
      [parsed.data.name, parsed.data.model, parsed.data.is_active, parsed.data.notes ?? null],
    );
    await setSetting(
      'active_fleet_count',
      (
        await query<{ count: number }>(
          'SELECT COUNT(*)::int AS count FROM fleet_skis WHERE is_active = TRUE',
        )
      ).rows[0].count,
    );
    res.status(201).json({ ski: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/admin/fleet/:id', async (req, res, next) => {
  try {
    const schema = z.object({
      name: z.string().optional(),
      model: z.string().optional(),
      is_active: z.boolean().optional(),
      notes: z.string().optional().nullable(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid ski update' });
      return;
    }
    const fields: string[] = [];
    const params: unknown[] = [];
    for (const [key, value] of Object.entries(parsed.data)) {
      params.push(value);
      fields.push(`${key} = $${params.length}`);
    }
    params.push(req.params.id);
    const result = await query(
      `UPDATE fleet_skis SET ${fields.join(', ')}, updated_at = NOW()
       WHERE id = $${params.length} RETURNING *`,
      params,
    );
    await setSetting(
      'active_fleet_count',
      (
        await query<{ count: number }>(
          'SELECT COUNT(*)::int AS count FROM fleet_skis WHERE is_active = TRUE',
        )
      ).rows[0].count,
    );
    res.json({ ski: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/admin/blackouts', async (_req, res, next) => {
  try {
    const result = await query(
      `SELECT * FROM blackout_dates ORDER BY blackout_date ASC`,
    );
    res.json({ blackouts: result.rows });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/admin/blackouts', async (req, res, next) => {
  try {
    const schema = z.object({
      blackout_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      reason: z.string().max(500).optional().nullable(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid blackout' });
      return;
    }
    const result = await query(
      `INSERT INTO blackout_dates (blackout_date, reason)
       VALUES ($1,$2)
       ON CONFLICT (blackout_date) DO UPDATE SET reason = EXCLUDED.reason
       RETURNING *`,
      [parsed.data.blackout_date, parsed.data.reason ?? null],
    );
    res.status(201).json({ blackout: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/admin/blackouts/:id', async (req, res, next) => {
  try {
    await query('DELETE FROM blackout_dates WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/admin/gift-cards', async (_req, res, next) => {
  try {
    const result = await query(
      `SELECT * FROM gift_cards ORDER BY created_at DESC LIMIT 200`,
    );
    res.json({ gift_cards: result.rows });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/admin/gift-cards', async (req, res, next) => {
  try {
    const schema = z.object({
      purchaser_name: z.string().min(2),
      purchaser_email: z.string().email(),
      recipient_name: z.string().optional(),
      recipient_email: z.string().email().optional().or(z.literal('')),
      message: z.string().optional(),
      amount_nzd: z.number().min(1).max(10000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid gift card' });
      return;
    }
    const card = await createGiftCard(
      {
        ...parsed.data,
        recipient_email: parsed.data.recipient_email || undefined,
      },
      pool,
    );
    res.status(201).json({ gift_card: card });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/admin/gift-cards/:id', async (req, res, next) => {
  try {
    const schema = z.object({
      status: z.enum(['active', 'redeemed', 'expired', 'void']).optional(),
      remaining_balance_nzd: z.number().min(0).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid update' });
      return;
    }
    const fields: string[] = [];
    const params: unknown[] = [];
    for (const [key, value] of Object.entries(parsed.data)) {
      params.push(value);
      fields.push(`${key} = $${params.length}`);
    }
    params.push(req.params.id);
    const result = await query(
      `UPDATE gift_cards SET ${fields.join(', ')}, updated_at = NOW()
       WHERE id = $${params.length} RETURNING *`,
      params,
    );
    res.json({ gift_card: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/admin/enquiries', async (_req, res, next) => {
  try {
    const result = await query(
      `SELECT * FROM enquiries ORDER BY created_at DESC LIMIT 200`,
    );
    res.json({ enquiries: result.rows });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/admin/enquiries/:id', async (req, res, next) => {
  try {
    const status = req.body?.status;
    if (!['new', 'in_progress', 'closed'].includes(status)) {
      res.status(400).json({ error: 'Invalid status' });
      return;
    }
    const result = await query(
      `UPDATE enquiries SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
      [status, req.params.id],
    );
    res.json({ enquiry: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/admin/settings', async (_req, res, next) => {
  try {
    const result = await query(`SELECT key, value FROM business_settings ORDER BY key`);
    res.json({ settings: Object.fromEntries(result.rows.map((r) => [r.key, r.value])) });
  } catch (err) {
    next(err);
  }
});

adminRouter.put('/admin/settings', async (req, res, next) => {
  try {
    const body = req.body;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Expected settings object' });
      return;
    }
    for (const [key, value] of Object.entries(body)) {
      await setSetting(key, value);
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
