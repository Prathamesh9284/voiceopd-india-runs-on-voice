import { requireDoctorApi } from '@/lib/auth/doctor';
import { readInput } from '@/lib/http/request';
import { handle, ok } from '@/lib/http/respond';
import { voiceEdit } from '@/lib/pipeline/consultation';

export const maxDuration = 300;

export const POST = handle(async (req, { params }) => {
  const { id } = await params;
  const doctorId = await requireDoctorApi();
  return ok(await voiceEdit(doctorId, id, await readInput(req)));
});
