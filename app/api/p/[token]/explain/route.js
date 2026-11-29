import { requirePatientSession } from '@/lib/auth/patient';
import { readJson } from '@/lib/http/request';
import { handle, ok } from '@/lib/http/respond';
import { explainInLanguage } from '@/lib/pipeline/patient';
import { explainLangSchema } from '@/lib/schemas';

export const POST = handle(async (req, { params }) => {
  const { token } = await params;
  const { language } = await readJson(req, explainLangSchema);
  return ok(await explainInLanguage(token, await requirePatientSession(), language));
});
