import { beforeAll, describe, expect, it } from 'vitest';
import dotenv from 'dotenv';
import request from 'supertest';
import { createApp } from '../server/app.js';
import { addDays, aucklandToday } from '../server/services/time.js';

dotenv.config();

const hasDb = Boolean(process.env.DATABASE_URL);
const app = createApp();

describe.runIf(hasDb)('API routes', () => {
  beforeAll(() => {
    process.env.ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'changeme-admin-dev';
    process.env.SESSION_SECRET = process.env.SESSION_SECRET || 'test-session-secret';
  });

  it('GET /api/health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  it('GET /api/catalog returns tiers and extras', async () => {
    const res = await request(app).get('/api/catalog');
    expect(res.status).toBe(200);
    expect(res.body.tiers.length).toBeGreaterThanOrEqual(10);
    expect(res.body.extras.length).toBeGreaterThanOrEqual(4);
    expect(res.body.settings.currency).toBe('NZD');
  });

  it('GET /api/availability enforces cutoff', async () => {
    const today = aucklandToday();
    const res = await request(app).get(
      `/api/availability?date=${today}&ski_count=1&duration_minutes=60`,
    );
    expect(res.status).toBe(200);
    expect(res.body.cutoff_blocked).toBe(true);
    expect(res.body.slots).toEqual([]);
  });

  it('GET /api/availability returns slots for future date', async () => {
    const date = addDays(aucklandToday(), 5);
    const res = await request(app).get(
      `/api/availability?date=${date}&ski_count=1&duration_minutes=60`,
    );
    expect(res.status).toBe(200);
    expect(res.body.cutoff_blocked).toBe(false);
    expect(res.body.slots.length).toBeGreaterThan(0);
  });

  it('admin login and bookings list', async () => {
    const login = await request(app)
      .post('/api/admin/login')
      .send({ password: process.env.ADMIN_PASSWORD });
    expect(login.status).toBe(200);
    expect(login.body.token).toBeTruthy();

    const list = await request(app)
      .get('/api/admin/bookings')
      .set('Authorization', `Bearer ${login.body.token}`);
    expect(list.status).toBe(200);
    expect(Array.isArray(list.body.bookings)).toBe(true);
  });

  it('POST /api/enquiries', async () => {
    const res = await request(app).post('/api/enquiries').send({
      kind: 'contact',
      name: 'API Tester',
      email: 'api@example.com',
      message: 'Hello from tests',
    });
    expect(res.status).toBe(201);
    expect(res.body.enquiry.id).toBeTruthy();
  });
});
