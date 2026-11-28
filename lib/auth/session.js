import { SignJWT, jwtVerify } from 'jose';
import { sessionSecret } from '@/lib/config/secrets';

const key = () => new TextEncoder().encode(sessionSecret());

export function signToken(payload, maxAgeSeconds) {
  return new SignJWT(payload).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime(`${maxAgeSeconds}s`).sign(key());
}

export async function verifyToken(token) {
  try {
    return (await jwtVerify(token, key())).payload;
  } catch {
    return null;
  }
}

export const cookieOptions = (secure, maxAge) => ({ httpOnly: true, sameSite: 'lax', secure, path: '/', maxAge });
