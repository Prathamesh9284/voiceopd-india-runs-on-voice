import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { getConfig } from '@/lib/config/app.config';
import { getEnv } from '@/lib/config/env';
import { sessionSecret } from '@/lib/config/secrets';
import { notFound } from '@/lib/http/errors';
import { extensionFor } from './mime';

const PREFIX = 'local:';
const root = () => path.resolve(getEnv().dataDir, 'files');

function relativePath(ref) {
  const rel = ref.slice(PREFIX.length);
  if (!ref.startsWith(PREFIX) || rel.includes('..')) throw notFound('File');
  return rel;
}

const sign = (rel, exp) => createHmac('sha256', sessionSecret()).update(`${rel}:${exp}`).digest('base64url');

export const id = 'local';
export const isConfigured = () => true;

export async function put({ buffer, mime, folder }) {
  const rel = `${folder}/${randomUUID()}.${extensionFor(mime)}`;
  const full = path.join(root(), rel);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, buffer);
  return `${PREFIX}${rel}`;
}

export const read = (ref) => readFile(path.join(root(), relativePath(ref)));

export async function signedUrl(ref) {
  const exp = Math.floor(Date.now() / 1000) + getConfig().storage.signedUrlTtlSeconds;
  return `/api/files?ref=${encodeURIComponent(ref)}&exp=${exp}&sig=${sign(relativePath(ref), exp)}`;
}

export function verifySignature(ref, exp, sig) {
  if (!sig || Number(exp) < Date.now() / 1000) return false;
  const expected = Buffer.from(sign(relativePath(ref), Number(exp)));
  const given = Buffer.from(sig);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
