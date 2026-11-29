import { requireDoctorApi } from '@/lib/auth/doctor';
import { doctorMetrics } from '@/lib/db/metrics';
import { handle, ok } from '@/lib/http/respond';
import { metricsRangeSchema } from '@/lib/schemas';

export const GET = handle(async (req) => {
  const doctorId = await requireDoctorApi();
  const { searchParams } = new URL(req.url);
  const { days } = metricsRangeSchema.parse({ days: searchParams.get('days') ?? '14' });
  return ok(await doctorMetrics(doctorId, days));
});
