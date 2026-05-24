import { isValidAsset } from './seed';

// ISO-8601 UTC with .000Z (or any 1-3 fractional digits) or +00:00 suffix.
const ISO_UTC_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|\+00:00)$/;

const MIN_DURATION_MS = 15 * 60 * 1000;
const MAX_DURATION_MS = 4 * 60 * 60 * 1000;
const MAX_OPERATION_LEN = 64;

export interface ValidJobBody {
  asset_id: string;
  operation: string;
  start_time: string;
  end_time: string;
}

export type ValidationResult =
  | { ok: true; data: ValidJobBody; startMs: number; endMs: number }
  | { ok: false; status: 400 | 422; error: string };

export const validateCreateJob = (body: unknown, nowMs: number = Date.now()): ValidationResult => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, status: 400, error: 'Request body must be a JSON object' };
  }
  const b = body as Record<string, unknown>;

  const required = ['asset_id', 'operation', 'start_time', 'end_time'] as const;
  for (const field of required) {
    if (!(field in b)) {
      return { ok: false, status: 400, error: `Missing required field: ${field}` };
    }
  }

  const { asset_id, operation, start_time, end_time } = b;

  if (typeof asset_id !== 'string' || asset_id.length === 0) {
    return { ok: false, status: 400, error: 'asset_id must be a non-empty string' };
  }
  if (typeof operation !== 'string' || operation.length === 0) {
    return { ok: false, status: 400, error: 'operation must be a non-empty string' };
  }
  if (typeof start_time !== 'string' || !ISO_UTC_RE.test(start_time)) {
    return {
      ok: false,
      status: 400,
      error: 'start_time must be an ISO-8601 UTC timestamp with Z or +00:00 suffix',
    };
  }
  if (typeof end_time !== 'string' || !ISO_UTC_RE.test(end_time)) {
    return {
      ok: false,
      status: 400,
      error: 'end_time must be an ISO-8601 UTC timestamp with Z or +00:00 suffix',
    };
  }

  const startMs = Date.parse(start_time);
  const endMs = Date.parse(end_time);
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) {
    return { ok: false, status: 400, error: 'start_time and end_time must be parseable timestamps' };
  }

  // Business rules -> 422
  if (operation.length > MAX_OPERATION_LEN) {
    return { ok: false, status: 422, error: `operation must be at most ${MAX_OPERATION_LEN} characters` };
  }
  if (!isValidAsset(asset_id)) {
    return { ok: false, status: 422, error: `Unknown asset_id: ${asset_id}` };
  }
  if (startMs >= endMs) {
    return { ok: false, status: 422, error: 'start_time must be strictly before end_time' };
  }
  if (startMs <= nowMs) {
    return { ok: false, status: 422, error: 'start_time must be strictly in the future' };
  }
  const duration = endMs - startMs;
  if (duration < MIN_DURATION_MS || duration > MAX_DURATION_MS) {
    return { ok: false, status: 422, error: 'Duration must be between 15 minutes and 4 hours inclusive' };
  }

  return {
    ok: true,
    data: { asset_id, operation, start_time, end_time },
    startMs,
    endMs,
  };
};
