import ActionButton from '@/components/doctor/ActionButton';
import { Card } from '@/components/ui';
import { t } from '@/lib/i18n';

export default function NextVisitPanel({ summary }) {
  const { openAlerts, unanswered, missedDoses, diary } = summary;
  const nothing = !openAlerts.length && !unanswered.length && !missedDoses;
  return (
    <Card className="space-y-4">
      <h2 className="text-lg font-semibold">{t('en', 'nextVisit.title')}</h2>
      <section className="space-y-2">
        <h3 className="font-medium text-red-800">{t('en', 'nextVisit.attention')}</h3>
        {nothing && <p className="text-sm text-slate-500">{t('en', 'nextVisit.nothing')}</p>}
        {openAlerts.map((alert) => (
          <div key={alert.id} className="flex items-center justify-between gap-2 rounded-lg bg-red-50 p-2 text-sm">
            <span>⚠ {alert.reason}</span>
            <ActionButton url={`/api/alerts/${alert.id}/ack`}>{t('en', 'alerts.acknowledge')}</ActionButton>
          </div>
        ))}
        {missedDoses > 0 && <p className="rounded-lg bg-amber-50 p-2 text-sm">{t('en', 'nextVisit.missedDoses', { count: missedDoses })}</p>}
        {unanswered.map((question) => (
          <div key={question.id} className="flex items-center justify-between gap-2 rounded-lg bg-amber-50 p-2 text-sm">
            <span>
              {t('en', 'nextVisit.unanswered')}: “{question.text}”
            </span>
            <ActionButton url={`/api/questions/${question.id}/seen`}>{t('en', 'nextVisit.markSeen')}</ActionButton>
          </div>
        ))}
      </section>
      <section className="space-y-1">
        <h3 className="font-medium">{t('en', 'nextVisit.progress')}</h3>
        {diary.length ? (
          <ul className="space-y-1 text-sm">
            {diary.map((entry) => (
              <li key={entry.id}>
                <span className="text-slate-500">{new Date(entry.createdAt).toLocaleDateString('en-IN')}:</span> {entry.summary ?? entry.transcript}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-500">{t('en', 'nextVisit.noDiary')}</p>
        )}
      </section>
    </Card>
  );
}
