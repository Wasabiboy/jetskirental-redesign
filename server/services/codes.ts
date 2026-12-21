import type { DbClient } from '../db.js';
import { query } from '../db.js';

function randomChunk(length = 4): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

export function formatBookingReference(date: string, suffix: string): string {
  const ymd = date.replace(/-/g, '');
  return `AJSR-${ymd}-${suffix.toUpperCase()}`;
}

export function formatGiftCardCode(suffix: string): string {
  return `AJSR-GIFT-${suffix.toUpperCase()}`;
}

export async function uniqueBookingReference(
  rentalDate: string,
  client: DbClient,
): Promise<string> {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const reference = formatBookingReference(rentalDate, randomChunk(4));
    const existing = await query(
      'SELECT 1 FROM bookings WHERE reference = $1',
      [reference],
      client,
    );
    if (!existing.rowCount) return reference;
  }
  throw new Error('Could not allocate booking reference');
}

export async function uniqueGiftCardCode(client: DbClient): Promise<string> {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const code = formatGiftCardCode(randomChunk(4));
    const existing = await query(
      'SELECT 1 FROM gift_cards WHERE UPPER(code) = UPPER($1)',
      [code],
      client,
    );
    if (!existing.rowCount) return code;
  }
  throw new Error('Could not allocate gift card code');
}
