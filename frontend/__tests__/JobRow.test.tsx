import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { JobRow } from '@/components/JobRow';
import type { Job } from '@/lib/types';

const base: Job = {
  id: 'job-uuid-123',
  asset_id: 'asset-001',
  operation: 'charge',
  start_time: '2030-01-01T00:00:00.000Z',
  end_time: '2030-01-01T01:00:00.000Z',
  state: 'PENDING',
  error_message: null,
  created_at: '2025-01-01T00:00:00.000Z',
  updated_at: '2025-01-01T00:00:00.000Z',
};

describe('<JobRow />', () => {
  it('exposes the required testids and the data-job-id attribute', () => {
    render(<JobRow job={base} />);
    const row = screen.getByTestId('job-row');
    expect(row).toHaveAttribute('data-job-id', 'job-uuid-123');
    expect(screen.getByTestId('job-state')).toHaveTextContent('PENDING');
  });

  it('renders FAILED + error_message when state is FAILED', () => {
    render(
      <JobRow
        job={{ ...base, state: 'FAILED', error_message: 'Simulated failure (asset-fault)' }}
      />,
    );
    expect(screen.getByTestId('job-state')).toHaveTextContent('FAILED');
    expect(screen.getByTestId('job-error')).toHaveTextContent('Simulated failure (asset-fault)');
  });

  it('renders an empty job-error for non-FAILED states even if error_message is set', () => {
    render(
      <JobRow job={{ ...base, state: 'COMPLETED', error_message: 'stale ignored message' }} />,
    );
    expect(screen.getByTestId('job-error')).toHaveTextContent('');
  });
});
