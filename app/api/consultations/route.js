import { requireDoctorApi } from '@/lib/auth/doctor';
import { readJson } from '@/lib/http/request';
import { handle, ok } from '@/lib/http/respond';
import { startConsultation } from '@/lib/pipeline/consultation';
import { startConsultationSchema } from '@/lib/schemas';

export const POST = handle(async (req) => {
  const doctorId = await requireDoctorApi();
  const { patientId } = await readJson(req, startConsultationSchema);
  return ok(await startConsultation(doctorId, patientId), 201);
});
