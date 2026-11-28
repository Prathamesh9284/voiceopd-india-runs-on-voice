import { requireDoctorApi } from '@/lib/auth/doctor';
import { createPatient, listPatients } from '@/lib/db/queries';
import { readJson } from '@/lib/http/request';
import { handle, ok } from '@/lib/http/respond';
import { newPatientSchema } from '@/lib/schemas';

export const GET = handle(async () => ok({ patients: await listPatients(await requireDoctorApi()) }));

export const POST = handle(async (req) => {
  const doctorId = await requireDoctorApi();
  const input = await readJson(req, newPatientSchema);
  const created = await createPatient(doctorId, {
    name: input.name,
    phone: input.phone,
    language: input.language,
    abhaNumber: input.abhaNumber || null,
    consentAt: new Date(),
  });
  return ok(created, 201);
});
