import { requireDoctorApi } from '@/lib/auth/doctor';
import { readInput } from '@/lib/http/request';
import { handle, ok } from '@/lib/http/respond';
import { receiveRecording } from '@/lib/pipeline/consultation';

// Next.js requires a literal here; it raises Vercel's limit for speech-to-text plus drafting.
export const maxDuration = 300;

export const POST = handle(async (req, { params }) => {
  const { id } = await params;
  const doctorId = await requireDoctorApi();
  return ok(await receiveRecording(doctorId, id, await readInput(req)));
});
