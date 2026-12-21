import dotenv from 'dotenv';
import { pool } from './db.js';

dotenv.config();

const tiers = [
  { slug: '30min', label: '30 Min', duration_minutes: 30, price_nzd: 130, sort_order: 1, is_best_value: false },
  { slug: '1hour', label: '1 Hour', duration_minutes: 60, price_nzd: 220, sort_order: 2, is_best_value: false },
  { slug: '90min', label: '1.5 Hours', duration_minutes: 90, price_nzd: 300, sort_order: 3, is_best_value: false },
  { slug: '2hours', label: '2 Hours', duration_minutes: 120, price_nzd: 400, sort_order: 4, is_best_value: true },
  { slug: '3hours', label: '3 Hours', duration_minutes: 180, price_nzd: 500, sort_order: 5, is_best_value: false },
  { slug: '4hours', label: '4 Hours', duration_minutes: 240, price_nzd: 600, sort_order: 6, is_best_value: false },
  { slug: '5hours', label: '5 Hours', duration_minutes: 300, price_nzd: 700, sort_order: 7, is_best_value: false },
  { slug: '6hours', label: '6 Hours', duration_minutes: 360, price_nzd: 800, sort_order: 8, is_best_value: false },
  { slug: '7hours', label: '7 Hours', duration_minutes: 420, price_nzd: 900, sort_order: 9, is_best_value: false },
  { slug: '8hours', label: '8 Hours', duration_minutes: 480, price_nzd: 990, sort_order: 10, is_best_value: false },
];

const extras = [
  { slug: 'single-kayak', name: 'Single Kayak', description: 'Single kayak hire', price_nzd: 25, price_unit: 'hour', sort_order: 1 },
  { slug: 'double-kayak', name: 'Double Kayak', description: 'Double kayak hire', price_nzd: 35, price_unit: 'hour', sort_order: 2 },
  { slug: 'sup', name: 'Stand-Up Paddleboard / SUP', description: 'Stand-up paddleboard hire', price_nzd: 25, price_unit: 'hour', sort_order: 3 },
  { slug: 'water-toys', name: 'Water Toys / Extras', description: 'Sea biscuit, wakeboard or water skis', price_nzd: 30, price_unit: 'hire', sort_order: 4 },
];

const settings: Record<string, unknown> = {
  bond_per_ski_nzd: 500,
  online_cutoff_days: 1,
  operating_hours_start: '08:30',
  operating_hours_end: '18:00',
  slot_interval_minutes: 30,
  active_fleet_count: 4,
  timezone: 'Pacific/Auckland',
  currency: 'NZD',
  phone: '021 401 616',
  email: 'lutz-gerhard@xtra.co.nz',
};

const fleet = [
  { name: 'Ski 1', model: 'Yamaha 2024' },
  { name: 'Ski 2', model: 'Yamaha 2024' },
  { name: 'Ski 3', model: 'Yamaha 2024' },
  { name: 'Ski 4', model: 'Yamaha 2024' },
];

async function seed() {
  for (const tier of tiers) {
    await pool.query(
      `INSERT INTO rental_tiers (slug, label, duration_minutes, price_nzd, max_riders, is_best_value, sort_order)
       VALUES ($1, $2, $3, $4, 3, $5, $6)
       ON CONFLICT (slug) DO UPDATE SET
         label = EXCLUDED.label,
         duration_minutes = EXCLUDED.duration_minutes,
         price_nzd = EXCLUDED.price_nzd,
         is_best_value = EXCLUDED.is_best_value,
         sort_order = EXCLUDED.sort_order,
         updated_at = NOW()`,
      [tier.slug, tier.label, tier.duration_minutes, tier.price_nzd, tier.is_best_value, tier.sort_order],
    );
  }

  for (const extra of extras) {
    await pool.query(
      `INSERT INTO extras (slug, name, description, price_nzd, price_unit, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (slug) DO UPDATE SET
         name = EXCLUDED.name,
         description = EXCLUDED.description,
         price_nzd = EXCLUDED.price_nzd,
         price_unit = EXCLUDED.price_unit,
         sort_order = EXCLUDED.sort_order,
         updated_at = NOW()`,
      [extra.slug, extra.name, extra.description, extra.price_nzd, extra.price_unit, extra.sort_order],
    );
  }

  for (const [key, value] of Object.entries(settings)) {
    await pool.query(
      `INSERT INTO business_settings (key, value)
       VALUES ($1, $2::jsonb)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
      [key, JSON.stringify(value)],
    );
  }

  const existingFleet = await pool.query('SELECT COUNT(*)::int AS count FROM fleet_skis');
  if ((existingFleet.rows[0]?.count ?? 0) === 0) {
    for (const ski of fleet) {
      await pool.query(
        `INSERT INTO fleet_skis (name, model, is_active) VALUES ($1, $2, TRUE)`,
        [ski.name, ski.model],
      );
    }
  }

  console.log('Seed complete');
}

seed()
  .then(async () => {
    await pool.end();
  })
  .catch(async (err) => {
    console.error(err);
    await pool.end();
    process.exit(1);
  });
