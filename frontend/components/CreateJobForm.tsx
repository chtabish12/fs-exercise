'use client';
import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { ApiError, UnauthorizedError, createJob } from '@/lib/api';
import type { CreateJobBody, Job } from '@/lib/types';

interface Props {
  token: string;
  onCreated: (job: Job) => void;
  onUnauthorized: () => void;
}

const formatIsoUtc = (d: Date): string =>
  d.toISOString().replace(/\.\d{3}Z$/, '.000Z');

const buildFutureTimes = (): Pick<CreateJobBody, 'start_time' | 'end_time'> => {
  const start = new Date(Date.now() + 60 * 60 * 1000); // +1 hour
  start.setUTCSeconds(0, 0); // round to the minute
  const end = new Date(start.getTime() + 60 * 60 * 1000); // +1 hour window
  return { start_time: formatIsoUtc(start), end_time: formatIsoUtc(end) };
};

const buildDefaults = (): CreateJobBody => ({
  asset_id: 'asset-001',
  operation: 'charge',
  ...buildFutureTimes(),
});

const labelStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '.25rem',
  fontSize: 13,
  fontWeight: 500,
};

const inputStyle: React.CSSProperties = {
  padding: '.4rem .5rem',
  border: '1px solid #d1d5db',
  borderRadius: 6,
  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
  fontSize: 13,
};

export const CreateJobForm = ({ token, onCreated, onUnauthorized }: Props): JSX.Element => {
  // Empty initial state so SSR and client hydration match; defaults are filled
  // in after mount in the effect below.
  const [form, setForm] = useState<CreateJobBody>({
    asset_id: '',
    operation: '',
    start_time: '',
    end_time: '',
  });
  const [error, setError] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setForm(buildDefaults());
  }, []);

  const update =
    (field: keyof CreateJobBody) =>
    (e: ChangeEvent<HTMLInputElement>): void => {
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
    };

  const refreshTimes = (): void => {
    setForm((prev) => ({ ...prev, ...buildFutureTimes() }));
  };

  const handleSubmit = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);
    try {
      const job = await createJob(token, form);
      onCreated(job);
      // Keep asset/operation, but regenerate timestamps so consecutive
      // submissions don't fail on stale "start_time in the past".
      setForm((prev) => ({ ...prev, ...buildFutureTimes() }));
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        onUnauthorized();
        return;
      }
      if (err instanceof ApiError) {
        setError(err.errorMessage);
        return;
      }
      setError('Network error contacting backend');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr) auto',
        gap: '.75rem',
        alignItems: 'end',
        padding: '1rem',
        border: '1px solid #e5e7eb',
        borderRadius: 8,
        marginBottom: '1.5rem',
      }}
    >
      <label style={labelStyle}>
        asset_id
        <input
          data-testid="create-job-asset"
          type="text"
          value={form.asset_id}
          onChange={update('asset_id')}
          style={inputStyle}
          autoComplete="off"
          spellCheck={false}
        />
      </label>
      <label style={labelStyle}>
        operation
        <input
          data-testid="create-job-operation"
          type="text"
          value={form.operation}
          onChange={update('operation')}
          style={inputStyle}
          autoComplete="off"
          spellCheck={false}
        />
      </label>
      <label style={labelStyle}>
        <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>start_time</span>
          <button
            type="button"
            onClick={refreshTimes}
            title="Reset start_time and end_time to now + 1h / now + 2h"
            style={{
              fontSize: 11,
              padding: '0 .35rem',
              background: 'transparent',
              border: '1px solid #d1d5db',
              borderRadius: 4,
              color: '#374151',
              cursor: 'pointer',
            }}
          >
            refresh
          </button>
        </span>
        <input
          data-testid="create-job-start"
          type="text"
          value={form.start_time}
          onChange={update('start_time')}
          style={inputStyle}
          autoComplete="off"
          spellCheck={false}
          placeholder="2026-05-19T14:00:00.000Z"
        />
      </label>
      <label style={labelStyle}>
        end_time
        <input
          data-testid="create-job-end"
          type="text"
          value={form.end_time}
          onChange={update('end_time')}
          style={inputStyle}
          autoComplete="off"
          spellCheck={false}
          placeholder="2026-05-19T15:00:00.000Z"
        />
      </label>
      <button
        data-testid="create-job-submit"
        type="submit"
        disabled={submitting}
        style={{
          padding: '.5rem 1rem',
          background: '#2563eb',
          color: '#fff',
          border: 0,
          borderRadius: 6,
          cursor: submitting ? 'wait' : 'pointer',
          opacity: submitting ? 0.7 : 1,
        }}
      >
        {submitting ? 'Submitting...' : 'Submit'}
      </button>
      <small
        style={{
          gridColumn: '1 / -1',
          color: '#6b7280',
          fontSize: 12,
          marginTop: '-.25rem',
        }}
      >
        Valid assets: <code>asset-001</code> to <code>asset-008</code>,{' '}
        <code>asset-fault</code> (always FAILs). Operations: <code>charge</code>,{' '}
        <code>discharge</code>, <code>maintenance</code>, <code>calibration</code>. Times are
        ISO-8601 UTC; duration 15 min to 4 h, start must be in the future.
      </small>
      <div
        data-testid="create-job-error"
        role="alert"
        style={{
          gridColumn: '1 / -1',
          color: '#b91c1c',
          fontSize: 13,
          minHeight: 18,
        }}
      >
        {error}
      </div>
    </form>
  );
};
