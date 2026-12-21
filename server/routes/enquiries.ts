import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';

export const enquiriesRouter = Router();

const schema = z.object({
  kind: z.enum(['contact', 'custom_hire', 'group']).default('contact'),
  name: z.string().min(2).max(120),
  email: z.string().email().max(200),
  phone: z.string().max(40).optional().nullable(),
  message: z.string().min(5).max(4000),
  preferred_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .nullable(),
  party_size: z.number().int().min(1).max(100).optional().nullable(),
});

enquiriesRouter.post('/enquiries', async (req, res, next) => {
  try {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid enquiry', details: parsed.error.flatten() });
      return;
    }

    const result = await query(
      `INSERT INTO enquiries (kind, name, email, phone, message, preferred_date, party_size)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING id, kind, created_at`,
      [
        parsed.data.kind,
        parsed.data.name.trim(),
        parsed.data.email.trim().toLowerCase(),
        parsed.data.phone?.trim() || null,
        parsed.data.message.trim(),
        parsed.data.preferred_date || null,
        parsed.data.party_size ?? null,
      ],
    );

    res.status(201).json({ enquiry: result.rows[0] });
  } catch (err) {
    next(err);
  }
});
