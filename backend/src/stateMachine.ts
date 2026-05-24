import { JobStore } from './store';
import { Job, JobState, JobUpdatePayload } from './types';

export type EmitJobUpdate = (userId: string, payload: JobUpdatePayload) => void;

const FAULT_ASSET_ID = 'asset-fault';
const FAULT_MESSAGE = 'Simulated failure (asset-fault)';

export class StateMachineRunner {
  constructor(
    private readonly store: JobStore,
    private readonly emit: EmitJobUpdate,
    private readonly toRunningMs: number,
    private readonly toTerminalMs: number,
  ) {}

  schedule(job: Job): void {
    setTimeout(() => this.toRunning(job.id), this.toRunningMs);
  }

  private toRunning(jobId: string): void {
    const current = this.store.get(jobId);
    if (!current || current.state !== 'PENDING') return;
    const updated = this.store.setState(jobId, 'RUNNING');
    if (!updated) return;
    this.emitUpdate(updated.user_id, updated.id, 'RUNNING', null, updated.updated_at);
    setTimeout(() => this.toTerminal(jobId), this.toTerminalMs);
  }

  private toTerminal(jobId: string): void {
    const current = this.store.get(jobId);
    if (!current || current.state !== 'RUNNING') return;
    const isFault = current.asset_id === FAULT_ASSET_ID;
    const next: JobState = isFault ? 'FAILED' : 'COMPLETED';
    const errorMessage = isFault ? FAULT_MESSAGE : null;
    const updated = this.store.setState(jobId, next, errorMessage);
    if (!updated) return;
    this.emitUpdate(updated.user_id, updated.id, next, errorMessage, updated.updated_at);
  }

  private emitUpdate(
    userId: string,
    jobId: string,
    state: JobState,
    errorMessage: string | null,
    timestamp: string,
  ): void {
    this.emit(userId, { job_id: jobId, state, error_message: errorMessage, timestamp });
  }
}
