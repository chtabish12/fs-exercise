import type { Job } from '@/lib/types';

interface Props {
  job: Job;
}

export const JobRow = ({ job }: Props): JSX.Element => {
  const errorText = job.state === 'FAILED' ? (job.error_message ?? '') : '';

  return (
    <div
      data-testid="job-row"
      data-job-id={job.id}
      className={`job-row state-${job.state.toLowerCase()}`}
      style={{
        display: 'grid',
        gridTemplateColumns: '8rem 8rem 8rem 7rem 1fr',
        gap: '1rem',
        padding: '.5rem .75rem',
        borderBottom: '1px solid #e5e7eb',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
        fontSize: 13,
      }}
    >
      <span title={job.id}>{job.id.slice(0, 8)}...</span>
      <span>{job.asset_id}</span>
      <span>{job.operation}</span>
      <span data-testid="job-state">{job.state}</span>
      <span data-testid="job-error" style={{ color: '#b91c1c' }}>
        {errorText}
      </span>
    </div>
  );
};
