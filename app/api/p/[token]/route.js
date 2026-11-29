import { requirePatientSession } from '@/lib/auth/patient';
import { handle, ok } from '@/lib/http/respond';
import { portalView } from '@/lib/pipeline/patient';

export const GET = handle(async (_req, { params }) => {
  const { token } = await params;
  return ok(await portalView(token, await requirePatientSession()));
});
