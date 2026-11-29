import { cookies } from 'next/headers';
import { getConfig } from '@/lib/config/app.config';
import { verifyRequired } from '@/lib/http/errors';
import { cookieOptions, signToken, verifyToken } from './session';

const COOKIE = 'vo_patient';

// The session belongs to the verified phone number, so it opens every visit for that person.
export async function startPatientSession(phone, secure) {
  const maxAge = getConfig().safety.patientSessionHours * 3600;
  (await cookies()).set(COOKIE, await signToken({ kind: 'patient', phone }, maxAge), cookieOptions(secure, maxAge));
}

export async function requirePatientSession() {
  const token = (await cookies()).get(COOKIE)?.value;
  const payload = token ? await verifyToken(token) : null;
  if (payload?.kind !== 'patient' || !payload.phone) throw verifyRequired();
  return payload.phone;
}
