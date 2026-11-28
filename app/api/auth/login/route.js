import { endDoctorSession, startDoctorSession } from '@/lib/auth/doctor';
import { verifyPassword } from '@/lib/auth/password';
import { findDoctorByEmail } from '@/lib/db/queries';
import { AppError } from '@/lib/http/errors';
import { isHttps, readJson } from '@/lib/http/request';
import { handle, ok } from '@/lib/http/respond';
import { loginSchema } from '@/lib/schemas';

export const POST = handle(async (req) => {
  const { email, password } = await readJson(req, loginSchema);
  const doctor = await findDoctorByEmail(email);
  if (!doctor || !(await verifyPassword(password, doctor.passwordHash))) {
    throw new AppError('bad_login', 'Email or password is incorrect.', 401);
  }
  await startDoctorSession(doctor.id, isHttps(req));
  return ok({ ok: true });
});

export const DELETE = handle(async () => {
  await endDoctorSession();
  return ok({ ok: true });
});
