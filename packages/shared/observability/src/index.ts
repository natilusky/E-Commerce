// Simple JSON logger
export const log = {
  info: (msg: string, data?: object) => console.log(JSON.stringify({ level: 'INFO', msg, ...data })),
  warn: (msg: string, data?: object) => console.warn(JSON.stringify({ level: 'WARN', msg, ...data })),
  error: (msg: string, err?: unknown) => console.error(JSON.stringify({ level: 'ERROR', msg, error: err instanceof Error ? err.message : err })),
};
