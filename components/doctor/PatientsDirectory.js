'use client';

import { useEffect, useState } from 'react';
import AddPatientForm from '@/components/doctor/AddPatientForm';
import PatientList from '@/components/doctor/PatientList';
import { SEARCH_ENTER_EVENT, usePatientQuery } from '@/lib/client/patientQuery';
import { matchesPatient, prefillFromSearch } from '@/lib/domain/patientSearch';

// The patients tab: the list filters as the doctor types in the header search (or the box
// shown here on phones). Enter on a search that finds nobody opens Add patient, pre-filled.
export default function PatientsDirectory({ patients, languages, languageNames, samples }) {
  const { query, setQuery } = usePatientQuery();
  const [adding, setAdding] = useState(null); // null = closed, else the form's starting values

  useEffect(() => {
    const onEnter = () => {
      if (query.trim() && !patients.some((p) => matchesPatient(p, query))) setAdding(prefillFromSearch(query));
    };
    window.addEventListener(SEARCH_ENTER_EVENT, onEnter);
    return () => window.removeEventListener(SEARCH_ENTER_EVENT, onEnter);
  }, [query, patients]);

  return (
    <>
      <AddPatientForm
        // A fresh form for every opening, starting from what was searched.
        key={adding ? JSON.stringify(adding) : 'closed'}
        open={Boolean(adding)}
        onOpenChange={(open) => setAdding(open ? {} : null)}
        prefill={adding ?? {}}
        languages={languages}
        samples={samples}
      />
      <PatientList
        patients={patients}
        languageNames={languageNames}
        query={query}
        onQueryChange={setQuery}
        onAddFromSearch={() => setAdding(prefillFromSearch(query))}
      />
    </>
  );
}
