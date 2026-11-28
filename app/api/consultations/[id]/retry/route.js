import { requireDoctorApi } from '@/lib/auth/doctor';
import { handle, ok } from '@/lib/http/respond';
import { processConsultation } from '@/lib/pipeline/consultation';

export const maxDuration = 300;

export const POST = handle(async (_req, { params }) => {
  const { id } = await params;
  return ok(await processConsultation(await requireDoctorApi(), id));
});
