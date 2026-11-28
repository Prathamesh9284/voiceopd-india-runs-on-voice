'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Card, inputClass } from '@/components/ui';
import { t } from '@/lib/i18n';

export default function PatientList({ patients, languageNames }) {
  const [query, setQuery] = useState('');
  const shown = patients.filter((p) => `${p.name} ${p.phone}`.toLowerCase().includes(query.toLowerCase()));
  if (!patients.length) return <p className="text-slate-500">{t('en', 'patients.empty')}</p>;
  return (
    <div className="space-y-2">
      <input className={inputClass} placeholder={t('en', 'patients.search')} value={query} onChange={(e) => setQuery(e.target.value)} />
      <ul className="space-y-2">
        {shown.map((p) => (
          <li key={p.id}>
            <Link href={`/patients/${p.id}`}>
              <Card className="flex items-center justify-between hover:ring-teal-400">
                <span className="font-medium">{p.name}</span>
                <span className="text-sm text-slate-500">{languageNames[p.language] ?? p.language}</span>
              </Card>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
