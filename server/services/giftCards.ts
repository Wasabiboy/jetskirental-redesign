import type { PoolClient } from 'pg';
import type { DbClient } from '../db.js';
import { query } from '../db.js';
import { uniqueGiftCardCode } from './codes.js';

export interface GiftCardRow {
  id: number;
  code: string;
  purchaser_name: string;
  purchaser_email: string;
  recipient_name: string | null;
  recipient_email: string | null;
  message: string | null;
  initial_amount_nzd: string;
  remaining_balance_nzd: string;
  status: string;
  expires_at: Date | null;
}

export async function validateGiftCard(
  code: string,
  client?: DbClient,
): Promise<{
  valid: boolean;
  code?: string;
  remaining_balance_nzd?: number;
  status?: string;
  reason?: string;
}> {
  const result = await query<GiftCardRow>(
    `SELECT * FROM gift_cards WHERE UPPER(code) = UPPER($1)`,
    [code.trim()],
    client,
  );
  const card = result.rows[0];
  if (!card) {
    return { valid: false, reason: 'Gift card not found' };
  }
  if (card.status === 'void') {
    return { valid: false, code: card.code, status: card.status, reason: 'Gift card is void' };
  }
  if (card.status === 'redeemed' || Number(card.remaining_balance_nzd) <= 0) {
    return {
      valid: false,
      code: card.code,
      status: card.status,
      remaining_balance_nzd: Number(card.remaining_balance_nzd),
      reason: 'Gift card has no remaining balance',
    };
  }
  if (card.expires_at && new Date(card.expires_at).getTime() < Date.now()) {
    return {
      valid: false,
      code: card.code,
      status: 'expired',
      reason: 'Gift card has expired',
    };
  }
  if (card.status !== 'active') {
    return {
      valid: false,
      code: card.code,
      status: card.status,
      reason: `Gift card status is ${card.status}`,
    };
  }

  return {
    valid: true,
    code: card.code,
    remaining_balance_nzd: Number(card.remaining_balance_nzd),
    status: card.status,
  };
}

export async function createGiftCard(
  input: {
    purchaser_name: string;
    purchaser_email: string;
    recipient_name?: string;
    recipient_email?: string;
    message?: string;
    amount_nzd: number;
    expires_at?: string | null;
  },
  client: DbClient,
) {
  if (input.amount_nzd <= 0) {
    throw new Error('Gift card amount must be positive');
  }
  const code = await uniqueGiftCardCode(client);
  const result = await query<GiftCardRow>(
    `INSERT INTO gift_cards (
      code, purchaser_name, purchaser_email, recipient_name, recipient_email,
      message, initial_amount_nzd, remaining_balance_nzd, status, expires_at
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$7,'active',$8)
    RETURNING *`,
    [
      code,
      input.purchaser_name.trim(),
      input.purchaser_email.trim().toLowerCase(),
      input.recipient_name?.trim() || null,
      input.recipient_email?.trim().toLowerCase() || null,
      input.message?.trim() || null,
      input.amount_nzd,
      input.expires_at ?? null,
    ],
    client,
  );
  return result.rows[0];
}

/** Atomically deduct from a gift card; returns amount actually applied. */
export async function redeemGiftCard(
  code: string,
  amountNeeded: number,
  client: PoolClient,
): Promise<{ applied: number; remaining: number; code: string }> {
  const locked = await query<GiftCardRow>(
    `SELECT * FROM gift_cards WHERE UPPER(code) = UPPER($1) FOR UPDATE`,
    [code.trim()],
    client,
  );
  const card = locked.rows[0];
  if (!card) throw new Error('Gift card not found');
  if (card.status !== 'active') throw new Error('Gift card is not active');
  if (card.expires_at && new Date(card.expires_at).getTime() < Date.now()) {
    throw new Error('Gift card has expired');
  }

  const balance = Number(card.remaining_balance_nzd);
  const applied = Math.min(balance, Math.max(0, amountNeeded));
  const remaining = Number((balance - applied).toFixed(2));
  const status = remaining <= 0 ? 'redeemed' : 'active';

  await query(
    `UPDATE gift_cards
     SET remaining_balance_nzd = $1, status = $2, updated_at = NOW()
     WHERE id = $3`,
    [remaining, status, card.id],
    client,
  );

  return { applied, remaining, code: card.code };
}
