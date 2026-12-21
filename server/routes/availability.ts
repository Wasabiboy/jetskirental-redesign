import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { getAvailability } from '../services/availability.js';

export const availabilityRouter = Router();

const querySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  ski_count: z.coerce.number().int().min(1).max(20).default(1),
  duration_minutes: z.coerce.number().int().positive().optional(),
  tier_id: z.coerce.number().int().positive().optional(),
});

availabilityRouter.get('/availability', async (req, res, next) => {
  try {
    const parsed = querySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid query', details: parsed.error.flatten() });
      return;
    }

    let duration = parsed.data.duration_minutes;
    if (!duration && parsed.data.tier_id) {
      const tier = await query<{ duration_minutes: number }>(
        'SELECT duration_minutes FROM rental_tiers WHERE id = $1 AND is_active = TRUE',
        [parsed.data.tier_id],
      );
      duration = tier.rows[0]?.duration_minutes;
    }
    if (!duration) {
      res.status(400).json({ error: 'duration_minutes or tier_id is required' });
      return;
    }

    const result = await getAvailability({
      date: parsed.data.date,
      durationMinutes: duration,
      skiCount: parsed.data.ski_count,
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});
