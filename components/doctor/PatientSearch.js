'use client';

import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { SEARCH_ENTER_EVENT, usePatientQuery } from '@/lib/client/patientQuery';
import { t } from '@/lib/i18n';

// Header search for the patients tab: it filters the list in place, with no dropdown.
// Enter tells the tab, which offers to add the patient when nobody matches.
export default function PatientSearch() {
  const { query, setQuery, onPatientsTab } = usePatientQuery();

  return (
    <div className="relative hidden w-80 sm:block md:w-60 lg:w-80 xl:w-96">
      <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setQuery('');
          if (e.key === 'Enter' && onPatientsTab) window.dispatchEvent(new Event(SEARCH_ENTER_EVENT));
        }}
        placeholder={t('en', 'patients.search')}
        className="h-9 pr-8 pl-8 [&::-webkit-search-cancel-button]:hidden"
        aria-label={t('en', 'patients.search')}
      />
      {query && (
        <button
          type="button"
          aria-label={t('en', 'search.clear')}
          className="absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          onClick={() => setQuery('')}
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  );
}
