import { describe, it, expect, beforeAll } from 'vitest';
import path from 'path';
import { loadSeed } from '../src/seed';
import { validateCreateJob } from '../src/validation';

beforeAll(() => {
  loadSeed(path.resolve(__dirname, '../../data/seed.json'));
});

const NOW = Date.parse('2026-05-19T12:00:00.000Z');

const validBody = {
  asset_id: 'asset-001',
  operation: 'charge',
  start_time: '2026-05-19T14:00:00.000Z',
  end_time: '2026-05-19T15:00:00.000Z',
};

describe('validateCreateJob', () => {
  it('accepts a well-formed body', () => {
    const r = validateCreateJob(validBody, NOW);
    expect(r.ok).toBe(true);
  });

  it('rejects a body that is not an object with 400', () => {
    const r = validateCreateJob('not-an-object', NOW);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.status).toBe(400);
  });

  it('rejects missing required fields with 400', () => {
    const r = validateCreateJob({ asset_id: 'asset-001' }, NOW);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.status).toBe(400);
  });

  it('rejects malformed timestamps with 400', () => {
    const r = validateCreateJob({ ...validBody, start_time: 'not-a-timestamp' }, NOW);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.status).toBe(400);
  });

  it('rejects start_time without UTC suffix with 400', () => {
    const r = validateCreateJob({ ...validBody, start_time: '2026-05-19T14:00:00' }, NOW);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.status).toBe(400);
  });

  it('rejects unknown asset with 422', () => {
    const r = validateCreateJob({ ...validBody, asset_id: 'asset-does-not-exist' }, NOW);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.status).toBe(422);
  });

  it('rejects start_time in the past with 422', () => {
    const r = validateCreateJob(
      { ...validBody, start_time: '2026-05-19T10:00:00.000Z', end_time: '2026-05-19T11:00:00.000Z' },
      NOW,
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.status).toBe(422);
  });

  it('rejects start_time equal to now with 422', () => {
    const r = validateCreateJob(
      { ...validBody, start_time: '2026-05-19T12:00:00.000Z', end_time: '2026-05-19T13:00:00.000Z' },
      NOW,
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.status).toBe(422);
  });

  it('rejects start_time >= end_time with 422', () => {
    const r = validateCreateJob(
      { ...validBody, start_time: '2026-05-19T15:00:00.000Z', end_time: '2026-05-19T15:00:00.000Z' },
      NOW,
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.status).toBe(422);
  });

  it('rejects duration < 15 minutes with 422', () => {
    const r = validateCreateJob(
      { ...validBody, end_time: '2026-05-19T14:05:00.000Z' },
      NOW,
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.status).toBe(422);
  });

  it('rejects duration > 4 hours with 422', () => {
    const r = validateCreateJob(
      { ...validBody, end_time: '2026-05-19T18:30:00.000Z' },
      NOW,
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.status).toBe(422);
  });

  it('accepts the asset-fault asset (a valid asset that the SM later marks FAILED)', () => {
    const r = validateCreateJob({ ...validBody, asset_id: 'asset-fault' }, NOW);
    expect(r.ok).toBe(true);
  });
});
