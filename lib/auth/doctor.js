import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { AppError } from '@/lib/http/errors';
import { cookieOptions, signToken, verifyToken } from './session';

const COOKIE = 'vo_doctor';
const MAX_AGE = 60 * 60 * 12;

export async function startDoctorSession(doctorId, secure) {
  const token = await signToken({ kind: 'doctor', sub: doctorId }, MAX_AGE);
  (await cookies()).set(COOKIE, token, cookieOptions(secure, MAX_AGE));
}

export async function endDoctorSession() {
  (await cookies()).delete(COOKIE);
}

async function currentDoctorId() {
  const token = (await cookies()).get(COOKIE)?.value;
  const payload = token ? await verifyToken(token) : null;
  return payload?.kind === 'doctor' ? payload.sub : null;
}

export async function requireDoctorPage() {
  const doctorId = await currentDoctorId();
  if (!doctorId) redirect('/login');
  return doctorId;
}

// Returns the signed-in doctor id or null, without redirecting (for public pages).
export async function optionalDoctorId() {
  return currentDoctorId();
}

export async function requireDoctorApi() {
  const doctorId = await currentDoctorId();
  if (!doctorId) throw new AppError('unauthorized', 'Please sign in.', 401);
  return doctorId;
}
