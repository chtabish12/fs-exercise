'use client';
import { useCallback, useEffect, useState } from 'react';
import { UnauthorizedError, listJobs } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { useJobsSocket } from '@/hooks/useJobsSocket';
import { CreateJobForm } from '@/components/CreateJobForm';
import { JobList } from '@/components/JobList';
import { LogoutButton } from '@/components/LogoutButton';
import type { Job, JobUpdate } from '@/lib/types';

export default function DashboardPage(): JSX.Element | null {
  const { token, ready, logout } = useAuth();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loadError, setLoadError] = useState<string>('');

  useEffect(() => {
    if (!ready || !token) return;
    let cancelled = false;
    listJobs(token)
      .then((list) => {
        if (!cancelled) setJobs(list);
      })
      .catch((err: unknown) => {
        if (err instanceof UnauthorizedError) {
          logout();
          return;
        }
        if (!cancelled) setLoadError('Failed to load jobs');
      });
    return () => {
      cancelled = true;
    };
  }, [ready, token, logout]);

  const handleUpdate = useCallback((u: JobUpdate): void => {
    setJobs((prev) =>
      prev.map((j) =>
        j.id === u.job_id
          ? { ...j, state: u.state, error_message: u.error_message, updated_at: u.timestamp }
          : j,
      ),
    );
  }, []);

  useJobsSocket(token, handleUpdate);

  const handleCreated = useCallback((job: Job): void => {
    setJobs((prev) => [job, ...prev]);
  }, []);

  if (!ready || !token) return null;

  return (
    <main style={{ maxWidth: 1024, margin: '2rem auto', padding: '0 1.5rem' }}>
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '1.25rem',
        }}
      >
        <div>
          <h1 style={{ margin: 0 }}>Operator dashboard</h1>
          <p style={{ margin: 0, color: '#6b7280', fontSize: 13 }}>
            Submit jobs and watch them progress live.
          </p>
        </div>
        <LogoutButton onLogout={logout} />
      </header>

      <CreateJobForm token={token} onCreated={handleCreated} onUnauthorized={logout} />

      {loadError && (
        <div style={{ color: '#b91c1c', marginBottom: '1rem', fontSize: 13 }}>{loadError}</div>
      )}

      <h2 style={{ marginTop: '1.5rem', marginBottom: '.5rem' }}>Jobs</h2>
      <JobList jobs={jobs} />
    </main>
  );
}
