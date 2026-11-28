import { Badge, Card } from '@/components/ui';
import { t } from '@/lib/i18n';
import { providerStatus } from '@/lib/providers/registry';

export const dynamic = 'force-dynamic';

export default function StatusPage() {
  const status = providerStatus();
  return (
    <>
      <h1 className="text-xl font-semibold">{t('en', 'status.title')}</h1>
      {Object.entries(status).map(([kind, providers]) => (
        <Card key={kind} className="space-y-2">
          <h2 className="font-medium uppercase">{kind}</h2>
          <ol className="space-y-1 text-sm">
            {providers.map((p, index) => (
              <li key={p.id} className="flex items-center justify-between">
                <span>
                  {index + 1}. {p.id}
                </span>
                <Badge tone={p.configured ? 'green' : 'slate'}>
                  {p.configured ? t('en', 'status.configured') : t('en', 'status.notSet')}
                </Badge>
              </li>
            ))}
          </ol>
        </Card>
      ))}
    </>
  );
}
