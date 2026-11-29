'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import ConsultationsChart from '@/components/doctor/metrics/ConsultationsChart';
import LanguageMixChart from '@/components/doctor/metrics/LanguageMixChart';
import NoteStatusChart from '@/components/doctor/metrics/NoteStatusChart';
import QuestionsChart from '@/components/doctor/metrics/QuestionsChart';
import StatTile from '@/components/StatTile';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/client/api';
import { t } from '@/lib/i18n';

const RANGES = [7, 14, 30];

export default function MetricsSection({ initial, initialDays = 14 }) {
  const [metrics, setMetrics] = useState(initial);
  const [days, setDays] = useState(initialDays);
  const [loading, setLoading] = useState(false);

  async function changeRange(next) {
    if (next === days || loading) return;
    setLoading(true);
    try {
      // Commit the range only after the data arrives, so a failed fetch leaves the toggle
      // and the charts consistently on the previous range rather than showing stale data.
      const data = await api(`/api/metrics?days=${next}`, { method: 'GET' });
      setMetrics(data);
      setDays(next);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  const { totals, consultationsSeries, noteStatus, languageMix, questionOutcomes } = metrics;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile value={totals.patients} label={t('en', 'dashboard.totalPatients')} />
        <StatTile value={totals.consultationsThisWeek} label={t('en', 'dashboard.thisWeek')} />
        <StatTile value={totals.pendingReviews} label={t('en', 'dashboard.pendingReviews')} />
        <StatTile value={totals.openAlerts} label={t('en', 'dashboard.openAlerts')} variant={totals.openAlerts ? 'warning' : undefined} />
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium text-muted-foreground">{t('en', 'dashboard.metrics')}</h2>
        <div className="inline-flex rounded-lg border p-0.5">
          {RANGES.map((r) => (
            <Button
              key={r}
              type="button"
              size="sm"
              variant={r === days ? 'secondary' : 'ghost'}
              className="h-7 px-3 text-xs"
              disabled={loading}
              onClick={() => changeRange(r)}
            >
              {t('en', `dashboard.range${r}`)}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('en', 'dashboard.consultationsOverTime')}</CardTitle>
          </CardHeader>
          <CardContent>{loading ? <Skeleton className="h-[180px] w-full" /> : <ConsultationsChart series={consultationsSeries} />}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('en', 'dashboard.noteStatus')}</CardTitle>
          </CardHeader>
          <CardContent>{loading ? <Skeleton className="h-[180px] w-full" /> : <NoteStatusChart status={noteStatus} />}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('en', 'dashboard.languageMix')}</CardTitle>
          </CardHeader>
          <CardContent>{loading ? <Skeleton className="h-[180px] w-full" /> : <LanguageMixChart mix={languageMix} />}</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('en', 'dashboard.questions')}</CardTitle>
          </CardHeader>
          <CardContent>{loading ? <Skeleton className="h-[180px] w-full" /> : <QuestionsChart outcomes={questionOutcomes} />}</CardContent>
        </Card>
      </div>
    </div>
  );
}
