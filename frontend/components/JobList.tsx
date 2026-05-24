import type { Job } from '@/lib/types';
import { JobRow } from './JobRow';

interface Props {
  jobs: Job[];
}

export const JobList = ({ jobs }: Props): JSX.Element => {
  return (
    <div
      data-testid="job-list"
      style={{ border: '1px solid #e5e7eb', borderRadius: 8, overflow: 'hidden' }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '8rem 8rem 8rem 7rem 1fr',
          gap: '1rem',
          padding: '.5rem .75rem',
          background: '#f3f4f6',
          fontWeight: 600,
          fontSize: 12,
        }}
      >
        <span>id</span>
        <span>asset</span>
        <span>operation</span>
        <span>state</span>
        <span>error</span>
      </div>
      {jobs.length === 0 ? (
        <div style={{ padding: '1rem', color: '#6b7280' }}>No jobs yet.</div>
      ) : (
        jobs.map((j) => <JobRow key={j.id} job={j} />)
      )}
    </div>
  );
};
