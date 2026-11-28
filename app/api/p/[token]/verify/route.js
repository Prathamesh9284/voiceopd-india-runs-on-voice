import { startPatientSession } from '@/lib/auth/patient';
import { isHttps, readJson } from '@/lib/http/request';
import { handle, ok } from '@/lib/http/respond';
import { verifyPhone } from '@/lib/pipeline/patient';
import { verifySchema } from '@/lib/schemas';

export const POST = handle(async (req, { params }) => {
  const { token } = await params;
  const { digits } = await readJson(req, verifySchema);
  await verifyPhone(token, digits);
  await startPatientSession(token, isHttps(req));
  return ok({ ok: true });
});
