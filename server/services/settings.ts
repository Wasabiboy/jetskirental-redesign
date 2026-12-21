import type { DbClient } from '../db.js';
import { query } from '../db.js';
import type { BusinessSettings } from '../types.js';
import { CURRENCY, TIMEZONE } from '../types.js';

const DEFAULTS: BusinessSettings = {
  bond_per_ski_nzd: 500,
  online_cutoff_days: 1,
  operating_hours_start: '08:30',
  operating_hours_end: '18:00',
  slot_interval_minutes: 30,
  active_fleet_count: 4,
  timezone: TIMEZONE,
  currency: CURRENCY,
  phone: '021 401 616',
  email: 'lutz-gerhard@xtra.co.nz',
};

function unwrapJson(value: unknown): unknown {
  if (typeof value === 'string') {
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  }
  return value;
}

export async function getSettings(client?: DbClient): Promise<BusinessSettings> {
  const result = await query<{ key: string; value: unknown }>(
    'SELECT key, value FROM business_settings',
    [],
    client,
  );

  const settings = { ...DEFAULTS };
  for (const row of result.rows) {
    const raw = unwrapJson(row.value);
    const key = row.key as keyof BusinessSettings;
    if (!(key in settings)) continue;

    if (typeof settings[key] === 'number') {
      (settings as Record<string, unknown>)[key] = Number(raw);
    } else {
      (settings as Record<string, unknown>)[key] = String(raw);
    }
  }

  return settings;
}

export async function setSetting(key: string, value: unknown, client?: DbClient) {
  await query(
    `INSERT INTO business_settings (key, value)
     VALUES ($1, $2::jsonb)
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
    [key, JSON.stringify(value)],
    client,
  );
}

export { DEFAULTS as DEFAULT_SETTINGS };
