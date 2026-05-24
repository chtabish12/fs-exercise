import path from 'path';

const parseSeconds = (value: string | undefined, fallback: number): number => {
  if (!value) return fallback;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};

export interface Config {
  port: number;
  seedPath: string;
  corsOrigin: string;
  transitionToRunningMs: number;
  transitionToTerminalMs: number;
}

export const config: Config = {
  port: Number(process.env.PORT ?? 8000),
  seedPath: process.env.SEED_PATH ?? path.resolve(__dirname, '../../data/seed.json'),
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:3000',
  transitionToRunningMs: parseSeconds(process.env.TRANSITION_TO_RUNNING_SECONDS, 1) * 1000,
  transitionToTerminalMs: parseSeconds(process.env.TRANSITION_TO_TERMINAL_SECONDS, 1) * 1000,
};
