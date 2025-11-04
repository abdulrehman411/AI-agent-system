import dotenv from 'dotenv';
dotenv.config();

const LEVELS = { debug: 0, info: 1, warn: 2, error: 3 };
const CURRENT = LEVELS[process.env.LOG_LEVEL?.toLowerCase()] ?? LEVELS.info;

function log(level, msg, meta = {}) {
  if (LEVELS[level] >= CURRENT) {
    const m = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    console.log(`[${new Date().toISOString()}] [${level.toUpperCase()}] ${msg}${m}`);
  }
}

export const logger = {
  debug: (m, d) => log('debug', m, d),
  info: (m, d) => log('info', m, d),
  warn: (m, d) => log('warn', m, d),
  error: (m, d) => log('error', m, d)
};
