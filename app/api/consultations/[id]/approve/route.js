import { requireDoctorApi } from '@/lib/auth/doctor';
import { handle, ok } from '@/lib/http/respond';
import { approve } from '@/lib/pipeline/consultation';

export const maxDuration = 300;

export const POST = handle(async (_req, { params }) => {
  const { id } = await params;
  return ok(await approve(await requireDoctorApi(), id));
});
