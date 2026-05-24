export type JobState = 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED';

export interface Job {
  id: string;
  user_id: string;
  asset_id: string;
  operation: string;
  start_time: string;
  end_time: string;
  state: JobState;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

export interface JobResponse {
  id: string;
  asset_id: string;
  operation: string;
  start_time: string;
  end_time: string;
  state: JobState;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

export interface JobUpdatePayload {
  job_id: string;
  state: JobState;
  error_message: string | null;
  timestamp: string;
}

export interface SeedUser {
  user_id: string;
  name: string;
  token: string;
}

export interface SeedAsset {
  asset_id: string;
  name: string;
  type: string;
  site_id: string;
}

export interface SeedData {
  users: SeedUser[];
  assets: SeedAsset[];
  operations: string[];
}
