import { randomUUID } from 'crypto';
import { Job, JobResponse, JobState } from './types';

export interface NewJobData {
  user_id: string;
  asset_id: string;
  operation: string;
  start_time: string;
  end_time: string;
}

export class JobStore {
  private readonly byId = new Map<string, Job>();
  // Per-user job ids ordered newest-first.
  private readonly byUser = new Map<string, string[]>();

  create(data: NewJobData): Job {
    const now = new Date().toISOString();
    const job: Job = {
      id: randomUUID(),
      user_id: data.user_id,
      asset_id: data.asset_id,
      operation: data.operation,
      start_time: data.start_time,
      end_time: data.end_time,
      state: 'PENDING',
      error_message: null,
      created_at: now,
      updated_at: now,
    };
    this.byId.set(job.id, job);
    const ids = this.byUser.get(data.user_id) ?? [];
    ids.unshift(job.id);
    this.byUser.set(data.user_id, ids);
    return job;
  }

  get(id: string): Job | undefined {
    return this.byId.get(id);
  }

  listByUser(userId: string): Job[] {
    const ids = this.byUser.get(userId) ?? [];
    const jobs: Job[] = [];
    for (const id of ids) {
      const j = this.byId.get(id);
      if (j) jobs.push(j);
    }
    return jobs;
  }

  setState(id: string, state: JobState, errorMessage: string | null = null): Job | undefined {
    const job = this.byId.get(id);
    if (!job) return undefined;
    job.state = state;
    job.error_message = errorMessage;
    job.updated_at = new Date().toISOString();
    return job;
  }

  toResponse(j: Job): JobResponse {
    return {
      id: j.id,
      asset_id: j.asset_id,
      operation: j.operation,
      start_time: j.start_time,
      end_time: j.end_time,
      state: j.state,
      error_message: j.error_message,
      created_at: j.created_at,
      updated_at: j.updated_at,
    };
  }
}
