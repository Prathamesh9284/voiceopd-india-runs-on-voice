import { requireDoctorApi } from '@/lib/auth/doctor';
import { doctorMetrics } from '@/lib/db/metrics';
import { readQuery } from '@/lib/http/request';
import { handle, ok } from '@/lib/http/respond';
import { metricsRangeSchema } from '@/lib/schemas';

export const GET = handle(async (req) => {
  const doctorId = await requireDoctorApi();
  const { days } = readQuery(new URL(req.url).searchParams, metricsRangeSchema);
  return ok(await doctorMetrics(doctorId, days));
});
