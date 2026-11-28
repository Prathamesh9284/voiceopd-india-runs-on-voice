'use client';

import { useState } from 'react';
import { Button, Field, inputClass } from '@/components/ui';
import { t } from '@/lib/i18n';

const EMPTY_MEDICINE = { name: '', dose: '', timing: '', duration: '' };
const toList = (value) => value.split(',').map((item) => item.trim()).filter(Boolean);

export default function NoteEditor({ note, showIcd10, onSave, busy }) {
  const [draft, setDraft] = useState(note);
  const set = (key, value) => setDraft({ ...draft, [key]: value });
  const setMedicine = (index, key, value) =>
    set('medicines', draft.medicines.map((m, i) => (i === index ? { ...m, [key]: value } : m)));

  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(draft);
      }}
    >
      <Field label={t('en', 'note.diagnosis')}>
        <input className={inputClass} value={draft.diagnosis} onChange={(e) => set('diagnosis', e.target.value)} />
      </Field>
      {showIcd10 && (
        <Field label={t('en', 'note.icd10')}>
          <input className={inputClass} value={draft.icd10.join(', ')} onChange={(e) => set('icd10', toList(e.target.value))} />
        </Field>
      )}
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-slate-700">{t('en', 'note.medicines')}</legend>
        {draft.medicines.map((medicine, index) => (
          <div key={index} className="grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-2">
            {['name', 'dose', 'timing', 'duration'].map((key) => (
              <input
                key={key}
                className={inputClass}
                placeholder={t('en', key === 'name' ? 'note.medicineName' : `note.${key}`)}
                value={medicine[key]}
                onChange={(e) => setMedicine(index, key, e.target.value)}
              />
            ))}
            <button type="button" className="col-span-2 text-left text-sm text-red-700" onClick={() => set('medicines', draft.medicines.filter((_, i) => i !== index))}>
              {t('en', 'note.remove')}
            </button>
          </div>
        ))}
        <Button type="button" variant="secondary" onClick={() => set('medicines', [...draft.medicines, EMPTY_MEDICINE])}>
          + {t('en', 'note.addMedicine')}
        </Button>
      </fieldset>
      <Field label={t('en', 'note.advice')}>
        <textarea className={inputClass} rows={3} value={draft.advice} onChange={(e) => set('advice', e.target.value)} />
      </Field>
      <Field label={t('en', 'note.warningSigns')}>
        <input className={inputClass} value={draft.warningSigns.join(', ')} onChange={(e) => set('warningSigns', toList(e.target.value))} />
      </Field>
      <Field label={t('en', 'note.followUp')}>
        <input className={inputClass} type="date" value={draft.followUpDate} onChange={(e) => set('followUpDate', e.target.value)} />
      </Field>
      <Button type="submit" variant="secondary" disabled={busy}>
        {t('en', 'consult.save')}
      </Button>
    </form>
  );
}
