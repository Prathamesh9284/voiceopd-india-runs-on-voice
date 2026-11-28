import { t } from '@/lib/i18n';
import { fallbackNotices } from '@/lib/providers/capabilities';

export default function FallbackBanner() {
  const notices = fallbackNotices();
  if (!notices.length) return null;
  return (
    <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900">
      <p className="font-medium">{t('en', 'fallback.title')}</p>
      <ul className="list-disc pl-5">
        {notices.map((key) => (
          <li key={key}>{t('en', key)}</li>
        ))}
      </ul>
    </div>
  );
}
