import { describe, it, expect, beforeAll } from 'vitest';
import path from 'path';
import express from 'express';
import request from 'supertest';
import { loadSeed } from '../src/seed';
import { requireAuth } from '../src/auth';

beforeAll(() => {
  loadSeed(path.resolve(__dirname, '../../data/seed.json'));
});

const buildApp = (): express.Express => {
  const app = express();
  app.get('/api/protected', requireAuth, (req, res) => {
    res.json({ user_id: req.userId });
  });
  return app;
};

describe('requireAuth middleware', () => {
  it('rejects requests with no Authorization header (401)', async () => {
    const r = await request(buildApp()).get('/api/protected');
    expect(r.status).toBe(401);
    expect(r.body.error).toBeTruthy();
  });

  it('rejects requests with a non-Bearer Authorization header (401)', async () => {
    const r = await request(buildApp())
      .get('/api/protected')
      .set('Authorization', 'Basic something');
    expect(r.status).toBe(401);
  });

  it('rejects requests with an unknown bearer token (401)', async () => {
    const r = await request(buildApp())
      .get('/api/protected')
      .set('Authorization', 'Bearer bogus-token');
    expect(r.status).toBe(401);
  });

  it('accepts requests with a valid bearer and maps to user_id', async () => {
    const r = await request(buildApp())
      .get('/api/protected')
      .set('Authorization', 'Bearer tok_alice_a1b2c3d4e5f6');
    expect(r.status).toBe(200);
    expect(r.body.user_id).toBe('user-001');
  });

  it('returns the canonical error shape on failure', async () => {
    const r = await request(buildApp()).get('/api/protected');
    expect(typeof r.body.error).toBe('string');
    expect(r.body.error.length).toBeGreaterThan(0);
  });
});
