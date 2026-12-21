import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db.js';
import { createGiftCard, validateGiftCard } from '../services/giftCards.js';

export const giftCardsRouter = Router();

giftCardsRouter.get('/gift-cards/validate', async (req, res, next) => {
  try {
    const code = typeof req.query.code === 'string' ? req.query.code : '';
    if (!code.trim()) {
      res.status(400).json({ error: 'code is required' });
      return;
    }
    const result = await validateGiftCard(code);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

const createSchema = z.object({
  purchaser_name: z.string().min(2).max(120),
  purchaser_email: z.string().email().max(200),
  recipient_name: z.string().max(120).optional(),
  recipient_email: z.string().email().max(200).optional().or(z.literal('')),
  message: z.string().max(500).optional(),
  amount_nzd: z.number().min(25).max(5000),
});

giftCardsRouter.post('/gift-cards', async (req, res, next) => {
  try {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid gift card', details: parsed.error.flatten() });
      return;
    }

    const expires = new Date();
    expires.setFullYear(expires.getFullYear() + 1);

    const card = await createGiftCard(
      {
        ...parsed.data,
        recipient_email: parsed.data.recipient_email || undefined,
        expires_at: expires.toISOString(),
      },
      pool,
    );

    res.status(201).json({
      gift_card: {
        code: card.code,
        initial_amount_nzd: Number(card.initial_amount_nzd),
        remaining_balance_nzd: Number(card.remaining_balance_nzd),
        status: card.status,
        expires_at: card.expires_at,
        recipient_name: card.recipient_name,
      },
    });
  } catch (err) {
    next(err);
  }
});
