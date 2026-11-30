'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';

export const SEARCH_ENTER_EVENT = 'patients:search-enter';

// The patients search lives in the URL (?q=) so the header box and the patients tab share it.
// On the patients tab it is updated in the browser only, so typing never reloads the page.
export function usePatientQuery() {
  const query = useSearchParams().get('q') ?? '';
  const pathname = usePathname();
  const router = useRouter();

  function setQuery(value) {
    const url = value ? `/patients?q=${encodeURIComponent(value)}` : '/patients';
    if (pathname === '/patients') window.history.replaceState(null, '', url);
    else router.push(url);
  }

  return { query, setQuery, onPatientsTab: pathname === '/patients' };
}
