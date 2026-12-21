import type { CatalogResponse } from './api';

export const CATALOG_FALLBACK: CatalogResponse = {
  source: 'fallback',
  settings: {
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
  },
  tiers: [
    { id: 1, slug: '30min', label: '30 Min', duration_minutes: 30, price_nzd: 130, max_riders: 3, is_best_value: false, sort_order: 1 },
    { id: 2, slug: '1hour', label: '1 Hour', duration_minutes: 60, price_nzd: 220, max_riders: 3, is_best_value: false, sort_order: 2 },
    { id: 3, slug: '90min', label: '1.5 Hours', duration_minutes: 90, price_nzd: 300, max_riders: 3, is_best_value: false, sort_order: 3 },
    { id: 4, slug: '2hours', label: '2 Hours', duration_minutes: 120, price_nzd: 400, max_riders: 3, is_best_value: true, sort_order: 4 },
    { id: 5, slug: '3hours', label: '3 Hours', duration_minutes: 180, price_nzd: 500, max_riders: 3, is_best_value: false, sort_order: 5 },
    { id: 6, slug: '4hours', label: '4 Hours', duration_minutes: 240, price_nzd: 600, max_riders: 3, is_best_value: false, sort_order: 6 },
    { id: 7, slug: '5hours', label: '5 Hours', duration_minutes: 300, price_nzd: 700, max_riders: 3, is_best_value: false, sort_order: 7 },
    { id: 8, slug: '6hours', label: '6 Hours', duration_minutes: 360, price_nzd: 800, max_riders: 3, is_best_value: false, sort_order: 8 },
    { id: 9, slug: '7hours', label: '7 Hours', duration_minutes: 420, price_nzd: 900, max_riders: 3, is_best_value: false, sort_order: 9 },
    { id: 10, slug: '8hours', label: '8 Hours', duration_minutes: 480, price_nzd: 990, max_riders: 3, is_best_value: false, sort_order: 10 },
  ],
  extras: [
    { id: 1, slug: 'single-kayak', name: 'Single Kayak', description: 'Single kayak hire', price_nzd: 25, price_unit: 'hour', sort_order: 1 },
    { id: 2, slug: 'double-kayak', name: 'Double Kayak', description: 'Double kayak hire', price_nzd: 35, price_unit: 'hour', sort_order: 2 },
    { id: 3, slug: 'sup', name: 'Stand-Up Paddleboard / SUP', description: 'Stand-up paddleboard hire', price_nzd: 25, price_unit: 'hour', sort_order: 3 },
    { id: 4, slug: 'water-toys', name: 'Water Toys / Extras', description: 'Sea biscuit, wakeboard or water skis', price_nzd: 30, price_unit: 'hire', sort_order: 4 },
  ],
};
