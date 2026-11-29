import { requireDoctorApi } from '@/lib/auth/doctor';
import { searchPatients } from '@/lib/db/queries';
import { handle, ok } from '@/lib/http/respond';

export const GET = handle(async (req) => {
  const doctorId = await requireDoctorApi();
  const query = new URL(req.url).searchParams.get('q') ?? '';
  return ok(await searchPatients(doctorId, query));
});
