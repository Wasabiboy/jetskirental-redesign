import { Router } from 'express';
import { z } from 'zod';
import { createBooking, getBookingByReference } from '../services/bookings.js';

export const bookingsRouter = Router();

const createSchema = z.object({
  tier_id: z.number().int().positive(),
  ski_count: z.number().int().min(1).max(4),
  rider_count: z.number().int().min(1).max(12),
  rental_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  start_time: z.string().regex(/^\d{2}:\d{2}/),
  customer_name: z.string().min(2).max(120),
  customer_email: z.string().email().max(200),
  customer_phone: z.string().min(6).max(40),
  extras: z
    .array(
      z.object({
        slug: z.string(),
        quantity: z.number().int().min(1).max(20),
      }),
    )
    .optional()
    .default([]),
  gift_card_code: z.string().optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),
});

bookingsRouter.post('/bookings', async (req, res, next) => {
  try {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid booking', details: parsed.error.flatten() });
      return;
    }

    const booking = await createBooking(parsed.data);
    res.status(201).json({ booking });
  } catch (err) {
    next(err);
  }
});

bookingsRouter.get('/bookings/:reference', async (req, res, next) => {
  try {
    const email = typeof req.query.email === 'string' ? req.query.email : undefined;
    if (!email) {
      res.status(400).json({ error: 'email query parameter is required' });
      return;
    }
    const booking = await getBookingByReference(req.params.reference, email);
    if (!booking) {
      res.status(404).json({ error: 'Booking not found' });
      return;
    }
    res.json({ booking });
  } catch (err) {
    next(err);
  }
});
