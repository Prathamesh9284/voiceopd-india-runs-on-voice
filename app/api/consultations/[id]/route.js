import { requireDoctorApi } from '@/lib/auth/doctor';
import { handle, ok } from '@/lib/http/respond';
import { getOwnedConsultation } from '@/lib/pipeline/consultation';

export const GET = handle(async (_req, { params }) => {
  const { id } = await params;
  return ok(await getOwnedConsultation(await requireDoctorApi(), id));
});
