import { notFound } from '@/lib/http/errors';
import { handle } from '@/lib/http/respond';
import { mimeFor } from '@/lib/providers/storage/mime';
import { read, verifySignature } from '@/lib/providers/storage/local';

// Serves locally stored audio only through signed, expiring links.
export const GET = handle(async (req) => {
  const params = new URL(req.url).searchParams;
  const ref = params.get('ref') ?? '';
  if (!verifySignature(ref, params.get('exp'), params.get('sig'))) throw notFound('File');
  const body = await read(ref);
  return new Response(body, { headers: { 'Content-Type': mimeFor(ref.split('.').pop()), 'Cache-Control': 'private, max-age=300' } });
});
