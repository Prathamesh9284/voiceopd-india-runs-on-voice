'use client';

import { ChevronRight, CornerDownLeft, Search } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { matchesPatient } from '@/lib/domain/patientSearch';
import { t } from '@/lib/i18n';

// Search by name or number. Enter on a search that finds nobody asks to add that patient.
export default function PatientList({ patients, languageNames, query, onQueryChange, onAddFromSearch }) {
  const shown = patients.filter((p) => matchesPatient(p, query));
  const nobody = query.trim() && !shown.length;

  return (
    <div className="space-y-3">
      <div className="relative sm:hidden">
        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-9"
          type="search"
          inputMode="search"
          placeholder={t('en', 'patients.search')}
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && nobody) onAddFromSearch();
          }}
        />
      </div>
      {nobody && (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-8 text-center text-sm text-muted-foreground">
            <p>{t('en', 'patients.noMatch', { query: query.trim() })}</p>
            <button type="button" onClick={onAddFromSearch} className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline">
              <CornerDownLeft className="size-4" />
              {t('en', 'patients.pressEnterToAdd')}
            </button>
          </CardContent>
        </Card>
      )}
      {!patients.length && !query.trim() && (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">{t('en', 'patients.empty')}</CardContent>
        </Card>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        {shown.map((p) => (
          <Link key={p.id} href={`/patients/${p.id}`} className="group">
            <Card className="py-4 transition-colors group-hover:border-primary">
              <CardContent className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{p.name}</p>
                  <p className="text-sm text-muted-foreground">{p.phone}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{languageNames[p.language] ?? p.language}</Badge>
                  <ChevronRight className="size-4 text-muted-foreground" />
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
