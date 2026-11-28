import { cookies } from 'next/headers';
import { getConfig } from '@/lib/config/app.config';
import { AppError } from '@/lib/http/errors';
import { cookieOptions, signToken, verifyToken } from './session';

const COOKIE = 'vo_patient';

export async function startPatientSession(linkToken, secure) {
  const maxAge = getConfig().safety.patientSessionHours * 3600;
  (await cookies()).set(COOKIE, await signToken({ kind: 'patient', link: linkToken }, maxAge), cookieOptions(secure, maxAge));
}

// The cookie proves this browser passed the phone check for this exact link.
export async function requirePatientApi(linkToken) {
  const token = (await cookies()).get(COOKIE)?.value;
  const payload = token ? await verifyToken(token) : null;
  if (payload?.kind !== 'patient' || payload.link !== linkToken) {
    throw new AppError('verify_required', 'Please enter your phone digits first.', 401);
  }
}
