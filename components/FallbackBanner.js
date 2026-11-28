import { Info } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { t } from '@/lib/i18n';
import { fallbackNotices } from '@/lib/providers/capabilities';

export default function FallbackBanner() {
  const notices = fallbackNotices();
  if (!notices.length) return null;
  return (
    <div className="mx-auto max-w-5xl px-4 pt-4">
      <Alert>
        <Info />
        <AlertTitle>{t('en', 'fallback.title')}</AlertTitle>
        <AlertDescription>
          <ul className="list-disc pl-4">
            {notices.map((key) => (
              <li key={key}>{t('en', key)}</li>
            ))}
          </ul>
        </AlertDescription>
      </Alert>
    </div>
  );
}
