import { CreateJobBody, Job } from './types';

export const BACKEND_URL: string =
  process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:8000';

export class UnauthorizedError extends Error {
  constructor() {
    super('Unauthorized');
    this.name = 'UnauthorizedError';
  }
}

export class ApiError extends Error {
  readonly status: number;
  readonly errorMessage: string;

  constructor(status: number, errorMessage: string) {
    super(errorMessage);
    this.name = 'ApiError';
    this.status = status;
    this.errorMessage = errorMessage;
  }
}

const request = async <T,>(path: string, token: string, init?: RequestInit): Promise<T> => {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
  };
  if (init?.headers) {
    Object.assign(headers, init.headers as Record<string, string>);
  }
  if (init?.body) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${BACKEND_URL}${path}`, { ...init, headers });
  if (res.status === 401) throw new UnauthorizedError();
  if (!res.ok) {
    let message = `Request failed with status ${res.status}`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body && typeof body.error === 'string' && body.error.length > 0) {
        message = body.error;
      }
    } catch {
      // body wasn't JSON; keep default message
    }
    throw new ApiError(res.status, message);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
};

export const listJobs = (token: string): Promise<Job[]> =>
  request<Job[]>('/api/jobs', token);

export const createJob = (token: string, body: CreateJobBody): Promise<Job> =>
  request<Job>('/api/jobs', token, { method: 'POST', body: JSON.stringify(body) });
