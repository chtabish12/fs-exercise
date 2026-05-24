type LogLevel = 'info' | 'warn' | 'error';

export const log = (level: LogLevel, message: string, fields: Record<string, unknown> = {}): void => {
  const entry = {
    ts: new Date().toISOString(),
    level,
    message,
    ...fields,
  };
  // Structured single-line JSON logging at request/event boundaries.
  // eslint-disable-next-line no-console
  console.log(JSON.stringify(entry));
};
