'use client';

import { ChevronRight, Search } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { t } from '@/lib/i18n';

export default function PatientList({ patients, languageNames }) {
  const [query, setQuery] = useState('');
  const shown = patients.filter((p) => `${p.name} ${p.phone}`.toLowerCase().includes(query.toLowerCase()));

  if (!patients.length) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-muted-foreground">{t('en', 'patients.empty')}</CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input className="pl-9" placeholder={t('en', 'patients.search')} value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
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
