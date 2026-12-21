import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { adminRouter } from './routes/admin.js';
import { availabilityRouter } from './routes/availability.js';
import { bookingsRouter } from './routes/bookings.js';
import { catalogRouter } from './routes/catalog.js';
import { enquiriesRouter } from './routes/enquiries.js';
import { giftCardsRouter } from './routes/giftCards.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: true,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'auckland-jet-ski-rentals' });
  });

  app.use('/api', catalogRouter);
  app.use('/api', availabilityRouter);
  app.use('/api', bookingsRouter);
  app.use('/api', giftCardsRouter);
  app.use('/api', enquiriesRouter);
  app.use('/api', adminRouter);

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const error = err as { status?: number; message?: string };
    const status = error.status && Number.isInteger(error.status) ? error.status : 500;
    if (status >= 500) {
      console.error(err);
    }
    res.status(status).json({
      error: error.message || 'Internal server error',
    });
  });

  if (process.env.NODE_ENV === 'production') {
    // Compiled server lives at dist/server; Vite output at dist/client
    const clientRoot = path.resolve(__dirname, '../client');
    app.use(express.static(clientRoot));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      res.sendFile(path.join(clientRoot, 'index.html'), (sendErr) => {
        if (sendErr) next(sendErr);
      });
    });
  }

  return app;
}
