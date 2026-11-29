'use client';

import { Search, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/client/api';
import { t } from '@/lib/i18n';

// Debounced, doctor-scoped patient lookup in the header. Selecting a result opens the patient.
export default function PatientSearch() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const boxRef = useRef(null);

  useEffect(() => {
    const term = query.trim();
    const id = setTimeout(async () => {
      if (!term) {
        setResults([]);
        return;
      }
      try {
        setResults(await api(`/api/patients/search?q=${encodeURIComponent(term)}`, { method: 'GET' }));
        setOpen(true);
      } catch {
        setResults([]);
      }
    }, 250);
    return () => clearTimeout(id);
  }, [query]);

  // Close the dropdown on an outside click.
  useEffect(() => {
    const onClick = (e) => boxRef.current && !boxRef.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  function go(id) {
    setQuery('');
    setResults([]);
    setOpen(false);
    router.push(`/patients/${id}`);
  }

  return (
    <div ref={boxRef} className="relative hidden w-56 sm:block">
      <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => results.length && setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false);
          if (e.key === 'Enter' && results[0]) go(results[0].id);
        }}
        placeholder={t('en', 'search.placeholder')}
        className="h-9 pl-8"
        aria-label={t('en', 'search.placeholder')}
      />
      {query && (
        <button type="button" aria-label={t('en', 'search.clear')} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" onClick={() => setQuery('')}>
          <X className="size-4" />
        </button>
      )}
      {open && (
        <ul className="absolute left-0 right-0 top-11 z-50 overflow-hidden rounded-md border bg-popover shadow-md">
          {results.length === 0 ? (
            <li className="px-3 py-2 text-sm text-muted-foreground">{t('en', 'search.noResults')}</li>
          ) : (
            results.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => go(p.id)} className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-muted">
                  <span className="truncate font-medium">{p.name}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{p.phone}</span>
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
