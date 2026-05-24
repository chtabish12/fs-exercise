import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { JobStore } from '../src/store';
import { StateMachineRunner } from '../src/stateMachine';
import { JobUpdatePayload } from '../src/types';

const makeRunner = (toRunningMs = 100, toTerminalMs = 100) => {
  const store = new JobStore();
  const emits: Array<{ userId: string; payload: JobUpdatePayload }> = [];
  const runner = new StateMachineRunner(
    store,
    (userId, payload) => emits.push({ userId, payload }),
    toRunningMs,
    toTerminalMs,
  );
  return { store, runner, emits };
};

describe('StateMachineRunner', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('transitions a normal job PENDING -> RUNNING -> COMPLETED and emits twice', () => {
    const { store, runner, emits } = makeRunner();
    const job = store.create({
      user_id: 'user-001',
      asset_id: 'asset-001',
      operation: 'charge',
      start_time: '2030-01-01T00:00:00.000Z',
      end_time: '2030-01-01T01:00:00.000Z',
    });
    runner.schedule(job);

    expect(store.get(job.id)?.state).toBe('PENDING');
    expect(emits).toHaveLength(0);

    vi.advanceTimersByTime(100);
    expect(store.get(job.id)?.state).toBe('RUNNING');
    expect(emits).toHaveLength(1);
    expect(emits[0]?.payload.state).toBe('RUNNING');
    expect(emits[0]?.payload.error_message).toBeNull();

    vi.advanceTimersByTime(100);
    expect(store.get(job.id)?.state).toBe('COMPLETED');
    expect(emits).toHaveLength(2);
    expect(emits[1]?.payload.state).toBe('COMPLETED');
    expect(emits[1]?.payload.error_message).toBeNull();
  });

  it('transitions an asset-fault job to FAILED with the canonical error_message', () => {
    const { store, runner, emits } = makeRunner();
    const job = store.create({
      user_id: 'user-002',
      asset_id: 'asset-fault',
      operation: 'calibration',
      start_time: '2030-01-01T00:00:00.000Z',
      end_time: '2030-01-01T01:00:00.000Z',
    });
    runner.schedule(job);

    vi.advanceTimersByTime(100);
    vi.advanceTimersByTime(100);

    const finalJob = store.get(job.id);
    expect(finalJob?.state).toBe('FAILED');
    expect(finalJob?.error_message).toBe('Simulated failure (asset-fault)');
    expect(emits[1]?.payload.state).toBe('FAILED');
    expect(emits[1]?.payload.error_message).toBe('Simulated failure (asset-fault)');
  });

  it('only emits to the owning user_id', () => {
    const { store, runner, emits } = makeRunner();
    const job = store.create({
      user_id: 'user-003',
      asset_id: 'asset-001',
      operation: 'discharge',
      start_time: '2030-01-01T00:00:00.000Z',
      end_time: '2030-01-01T01:00:00.000Z',
    });
    runner.schedule(job);

    vi.advanceTimersByTime(100);
    vi.advanceTimersByTime(100);

    for (const e of emits) {
      expect(e.userId).toBe('user-003');
    }
  });

  it('does not transition further once terminal', () => {
    const { store, runner } = makeRunner();
    const job = store.create({
      user_id: 'user-001',
      asset_id: 'asset-001',
      operation: 'charge',
      start_time: '2030-01-01T00:00:00.000Z',
      end_time: '2030-01-01T01:00:00.000Z',
    });
    runner.schedule(job);

    vi.advanceTimersByTime(1000);
    const completed = store.get(job.id);
    expect(completed?.state).toBe('COMPLETED');
    const completedAt = completed?.updated_at;

    // Further timer ticks must not mutate state or updated_at.
    vi.advanceTimersByTime(5000);
    const after = store.get(job.id);
    expect(after?.state).toBe('COMPLETED');
    expect(after?.updated_at).toBe(completedAt);
  });
});
