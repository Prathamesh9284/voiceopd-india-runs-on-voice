import { requireDoctorApi } from '@/lib/auth/doctor';
import { handle, ok } from '@/lib/http/respond';
import { markSent } from '@/lib/pipeline/consultation';

export const POST = handle(async (_req, { params }) => {
  const { id } = await params;
  return ok(await markSent(await requireDoctorApi(), id));
});
