import { requirePatientApi } from '@/lib/auth/patient';
import { readInput } from '@/lib/http/request';
import { handle, ok } from '@/lib/http/respond';
import { askQuestion } from '@/lib/pipeline/patient';

export const maxDuration = 300;

export const POST = handle(async (req, { params }) => {
  const { token } = await params;
  await requirePatientApi(token);
  return ok(await askQuestion(token, await readInput(req)));
});
