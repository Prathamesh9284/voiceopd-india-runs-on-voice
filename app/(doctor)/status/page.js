import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { t } from '@/lib/i18n';
import { providerStatus } from '@/lib/providers/registry';

export const dynamic = 'force-dynamic';

export default function StatusPage() {
  const status = providerStatus();
  return (
    <>
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">{t('en', 'status.title')}</h1>
        <p className="text-sm text-muted-foreground">{t('en', 'status.subtitle')}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {Object.entries(status).map(([kind, providers]) => (
          <Card key={kind}>
            <CardHeader>
              <CardTitle>{t('en', `status.kind.${kind}`)}</CardTitle>
              <CardDescription>{t('en', 'status.order')}</CardDescription>
            </CardHeader>
            <CardContent>
              <ol className="divide-y">
                {providers.map((p, index) => (
                  <li key={p.id} className="flex items-center justify-between py-2 text-sm">
                    <span>
                      <span className="mr-2 text-muted-foreground">{index + 1}.</span>
                      {p.id}
                    </span>
                    <Badge variant={p.configured ? 'default' : 'outline'}>
                      {p.configured ? t('en', 'status.configured') : t('en', 'status.notSet')}
                    </Badge>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}
