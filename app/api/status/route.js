import { handle, ok } from '@/lib/http/respond';
import { fallbackNotices } from '@/lib/providers/capabilities';
import { providerStatus } from '@/lib/providers/registry';

export const GET = handle(async () => ok({ providers: providerStatus(), fallback: fallbackNotices() }));
