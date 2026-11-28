import { CircleAlert, MessageCircleQuestion, PillBottle } from 'lucide-react';
import ActionButton from '@/components/doctor/ActionButton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { t } from '@/lib/i18n';

const formatDate = (value) => new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

export default function NextVisitPanel({ summary }) {
  const { openAlerts, unanswered, missedDoses, diary } = summary;
  const nothing = !openAlerts.length && !unanswered.length && !missedDoses;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('en', 'nextVisit.title')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <section className="space-y-3">
          <h3 className="text-sm font-medium">{t('en', 'nextVisit.attention')}</h3>
          {nothing && <p className="text-sm text-muted-foreground">{t('en', 'nextVisit.nothing')}</p>}
          {openAlerts.map((alert) => (
            <Alert key={alert.id} variant="destructive" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <CircleAlert className="size-4 shrink-0" />
                <AlertDescription className="text-destructive">{alert.reason}</AlertDescription>
              </div>
              <ActionButton url={`/api/alerts/${alert.id}/ack`}>{t('en', 'alerts.acknowledge')}</ActionButton>
            </Alert>
          ))}
          {missedDoses > 0 && (
            <Alert>
              <PillBottle />
              <AlertDescription>{t('en', 'nextVisit.missedDoses', { count: missedDoses })}</AlertDescription>
            </Alert>
          )}
          {unanswered.map((question) => (
            <Alert key={question.id} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <MessageCircleQuestion className="size-4 shrink-0" />
                <AlertDescription>
                  {t('en', 'nextVisit.unanswered')}: “{question.text}”
                </AlertDescription>
              </div>
              <ActionButton url={`/api/questions/${question.id}/seen`}>{t('en', 'nextVisit.markSeen')}</ActionButton>
            </Alert>
          ))}
        </section>
        <Separator />
        <section className="space-y-3">
          <h3 className="text-sm font-medium">{t('en', 'nextVisit.progress')}</h3>
          {diary.length ? (
            <ul className="space-y-2 text-sm">
              {diary.map((entry) => (
                <li key={entry.id} className="flex gap-3">
                  <span className="w-14 shrink-0 text-muted-foreground">{formatDate(entry.createdAt)}</span>
                  <span>{entry.summary ?? entry.transcript}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">{t('en', 'nextVisit.noDiary')}</p>
          )}
        </section>
      </CardContent>
    </Card>
  );
}
