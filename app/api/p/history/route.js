import { requirePatientSession } from '@/lib/auth/patient';
import { handle, ok } from '@/lib/http/respond';
import { visitHistory } from '@/lib/pipeline/patient';

export const GET = handle(async () => ok(await visitHistory(await requirePatientSession())));
