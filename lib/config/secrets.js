import { randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { getEnv } from './env';

// Without SESSION_SECRET, a generated secret is kept in the data folder rather than in
// memory: Next.js loads routes and pages as separate module copies, and they must all
// sign and verify sessions with the same secret (also across restarts).
function storedSecret() {
  const file = path.join(getEnv().dataDir, 'session-secret');
  try {
    return readFileSync(file, 'utf8').trim();
  } catch {
    mkdirSync(path.dirname(file), { recursive: true });
    try {
      writeFileSync(file, randomBytes(32).toString('hex'), { flag: 'wx' });
      console.warn(`[voiceopd] SESSION_SECRET not set: generated one in ${file}.`);
    } catch (err) {
      if (err.code !== 'EEXIST') throw err; // another module copy wrote it first
    }
    return readFileSync(file, 'utf8').trim();
  }
}

export function sessionSecret() {
  return getEnv().sessionSecret ?? storedSecret();
}
