import { requireDoctorApi } from '@/lib/auth/doctor';
import { readJson } from '@/lib/http/request';
import { handle, ok } from '@/lib/http/respond';
import { updateNote } from '@/lib/pipeline/consultation';
import { noteUpdateSchema } from '@/lib/schemas';

export const PATCH = handle(async (req, { params }) => {
  const { id } = await params;
  const doctorId = await requireDoctorApi();
  const { note } = await readJson(req, noteUpdateSchema);
  return ok(await updateNote(doctorId, id, note));
});
