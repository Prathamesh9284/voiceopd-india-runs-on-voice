import { startDoctorSession } from '@/lib/auth/doctor';
import { getConfig } from '@/lib/config/app.config';
import { getEnv } from '@/lib/config/env';
import { findDoctorByEmail } from '@/lib/db/queries';
import { notFound } from '@/lib/http/errors';
import { isHttps } from '@/lib/http/request';
import { handle, ok } from '@/lib/http/respond';

// "Use demo account" signs straight into the demo clinic, so its password never reaches the page.
// Off when DEMO_LOGIN=off.
export const POST = handle(async (req) => {
  if (!getEnv().demoLogin) throw notFound('Demo account');
  const doctor = await findDoctorByEmail(getConfig().demo.doctorEmail);
  if (!doctor) throw notFound('Demo account');
  await startDoctorSession(doctor.id, isHttps(req));
  return ok({ ok: true });
});
