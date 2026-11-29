import { CalendarHeart } from 'lucide-react';
import StatTile from '@/components/StatTile';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { t } from '@/lib/i18n';

const STREAK_DAYS = 14;
const isoDaysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
};
const formatDate = (iso) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

// Human phrase for the next-visit card, in the patient's language.
function whenPhrase(nextFollowUp, lang) {
  const diff = Math.round((new Date(nextFollowUp.date) - new Date(isoDaysAgo(0))) / 86400000);
  if (diff <= -1) return t(lang, 'patient.visitOverdue', { n: Math.abs(diff) });
  if (diff === 0) return t(lang, 'patient.visitToday');
  if (diff === 1) return t(lang, 'patient.tomorrow');
  return t(lang, 'patient.inDays', { n: diff });
}

// Patient activity: a prominent next-visit card + check-in counts with a 14-day streak.
// Read-only, encouraging — never a clinical claim. `metrics` is from patientMetrics().
export default function PatientMetrics({ metrics, lang }) {
  const { nextFollowUp, diaryDates, diaryCount, questionCount, daysSinceVisit } = metrics;
  const streak = Array.from({ length: STREAK_DAYS }, (_, i) => diaryDates.includes(isoDaysAgo(STREAK_DAYS - 1 - i)));

  return (
    <div className="space-y-4">
      <Card className="border-primary/30 bg-accent/40">
        <CardContent className="flex items-center gap-4 py-5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <CalendarHeart className="size-5" />
          </span>
          <div className="font-deva">
            <p className="text-sm text-muted-foreground">{t(lang, 'patient.nextVisit')}</p>
            {nextFollowUp ? (
              <p className="text-lg font-semibold text-foreground">
                {whenPhrase(nextFollowUp, lang)} · {formatDate(nextFollowUp.date)}
              </p>
            ) : (
              <p className="text-lg font-medium text-muted-foreground">{t(lang, 'patient.noFollowUp')}</p>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-deva text-base">{t(lang, 'patient.checkIns')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <StatTile value={diaryCount} label={t(lang, 'patient.entries')} />
            <StatTile value={questionCount} label={t(lang, 'patient.questionsAsked')} />
            <StatTile value={daysSinceVisit ?? '—'} label={t(lang, 'patient.daysSinceVisit')} />
          </div>
          <div className="flex gap-1" aria-hidden="true">
            {streak.map((filled, i) => (
              <span key={i} className={`h-2 flex-1 rounded-full ${filled ? 'bg-primary' : 'bg-muted'}`} />
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
