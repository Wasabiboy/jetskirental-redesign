import { beforeAll, describe, expect, it } from 'vitest';
import dotenv from 'dotenv';
import { pool } from '../server/db.js';
import { createGiftCard, redeemGiftCard, validateGiftCard } from '../server/services/giftCards.js';

dotenv.config();

const hasDb = Boolean(process.env.DATABASE_URL);

describe.runIf(hasDb)('gift card validation and redemption', () => {
  beforeAll(async () => {
    await pool.query('SELECT 1');
  });

  it('validates active cards and rejects empty balance', async () => {
    const card = await createGiftCard(
      {
        purchaser_name: 'Test Buyer',
        purchaser_email: 'buyer@example.com',
        amount_nzd: 100,
      },
      pool,
    );

    const ok = await validateGiftCard(card.code);
    expect(ok.valid).toBe(true);
    expect(ok.remaining_balance_nzd).toBe(100);

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const first = await redeemGiftCard(card.code, 60, client);
      expect(first.applied).toBe(60);
      expect(first.remaining).toBe(40);
      const second = await redeemGiftCard(card.code, 50, client);
      expect(second.applied).toBe(40);
      expect(second.remaining).toBe(0);
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }

    const after = await validateGiftCard(card.code);
    expect(after.valid).toBe(false);
  });

  it('rejects unknown codes', async () => {
    const result = await validateGiftCard('AJSR-GIFT-ZZZZ');
    expect(result.valid).toBe(false);
  });
});
