import { randomBytes } from 'node:crypto';
import { getEnv } from './env';

let generated;

// A keyless run still needs a signing secret; a random one is fine for a single
// process but invalidates sessions on restart, so we say so once.
export function sessionSecret() {
  const configured = getEnv().sessionSecret;
  if (configured) return configured;
  if (!generated) {
    generated = randomBytes(32).toString('hex');
    console.warn('[voiceopd] SESSION_SECRET not set: using a random secret, sessions reset on restart.');
  }
  return generated;
}
