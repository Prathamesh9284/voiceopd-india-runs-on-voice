import { CalendarClock } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FOLLOWUP_BADGE } from '@/lib/domain/followupBadge';
import { t } from '@/lib/i18n';

const formatDate = (iso) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

// Approved consultations with a follow-up date, overdue/today first (from upcomingFollowUps).
export default function UpcomingFollowUps({ rows }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CalendarClock className="size-5 text-primary" />
          {t('en', 'dashboard.followUps')}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('en', 'dashboard.noFollowUps')}</p>
        ) : (
          rows.map((row) => {
            const badge = FOLLOWUP_BADGE[row.status];
            return (
              <Link
                key={row.consultationId}
                href={`/patients/${row.patientId}`}
                className="flex items-center justify-between gap-3 rounded-md border p-3 text-sm hover:bg-muted/50"
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium">{row.patientName}</span>
                  <span className="block text-muted-foreground">{formatDate(row.followUpDate)}</span>
                </span>
                <Badge className={badge.className}>{t('en', badge.label)}</Badge>
              </Link>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
