import { requireDoctorApi } from '@/lib/auth/doctor';
import { markQuestionSeen } from '@/lib/db/queries';
import { notFound } from '@/lib/http/errors';
import { handle, ok } from '@/lib/http/respond';

export const POST = handle(async (_req, { params }) => {
  const { id } = await params;
  const question = await markQuestionSeen(await requireDoctorApi(), id);
  if (!question) throw notFound('Question');
  return ok(question);
});
