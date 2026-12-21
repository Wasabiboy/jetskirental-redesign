import { Router } from 'express';
import { query } from '../db.js';
import { getSettings } from '../services/settings.js';
import { FALLBACK_CATALOG } from '../fallbackCatalog.js';

export const catalogRouter = Router();

catalogRouter.get('/catalog', async (_req, res, next) => {
  try {
    const [tiers, extras, settings] = await Promise.all([
      query(
        `SELECT id, slug, label, duration_minutes, price_nzd::float8 AS price_nzd,
                max_riders, is_best_value, sort_order
         FROM rental_tiers
         WHERE is_active = TRUE
         ORDER BY sort_order ASC, duration_minutes ASC`,
      ),
      query(
        `SELECT id, slug, name, description, price_nzd::float8 AS price_nzd,
                price_unit, sort_order
         FROM extras
         WHERE is_active = TRUE
         ORDER BY sort_order ASC, id ASC`,
      ),
      getSettings(),
    ]);

    if (!tiers.rows.length) {
      res.json({
        ...FALLBACK_CATALOG,
        settings,
        source: 'fallback',
      });
      return;
    }

    res.json({
      tiers: tiers.rows,
      extras: extras.rows,
      settings,
      source: 'database',
    });
  } catch (err) {
    // DB unreachable or unseeded — serve static fallback so the landing page still works.
    console.error('catalog fallback', err);
    res.json({ ...FALLBACK_CATALOG, source: 'fallback' });
  }
});
