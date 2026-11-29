'use client';

import { Plus, Save, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { t } from '@/lib/i18n';
import { noteSchema } from '@/lib/schemas';

const EMPTY_MEDICINE = {
  name: '',
  dose: '',
  morning: false,
  noon: false,
  evening: false,
  night: false,
  beforeFood: false,
  afterFood: false,
  asNeeded: false,
  days: '',
  instructions: '',
};
const MEDICINE_FIELDS = [
  ['name', 'note.medicineName'],
  ['dose', 'note.dose'],
  ['days', 'note.days'],
  ['instructions', 'note.instructions'],
];
// The ticks become the patient's dose chart, so the doctor confirms them here.
const MEDICINE_TICKS = ['morning', 'noon', 'evening', 'night', 'beforeFood', 'afterFood', 'asNeeded'];
const toList = (value) => value.split(',').map((item) => item.trim()).filter(Boolean);

export default function NoteEditor({ note, showIcd10, onSave, busy }) {
  // Parsing fills the chart fields and converts drafts saved in the older free-text format.
  const [draft, setDraft] = useState(() => noteSchema.parse(note));
  const set = (key, value) => setDraft((current) => ({ ...current, [key]: value }));
  const setMedicine = (index, key, value) =>
    set('medicines', draft.medicines.map((m, i) => (i === index ? { ...m, [key]: value } : m)));

  return (
    <form
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(draft);
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="diagnosis">{t('en', 'note.diagnosis')}</Label>
          <Input id="diagnosis" value={draft.diagnosis} onChange={(e) => set('diagnosis', e.target.value)} />
        </div>
        {showIcd10 && (
          <div className="space-y-2">
            <Label htmlFor="icd10">{t('en', 'note.icd10')}</Label>
            <Input id="icd10" value={draft.icd10.join(', ')} onChange={(e) => set('icd10', toList(e.target.value))} />
          </div>
        )}
      </div>

      <div className="space-y-3">
        <Label>{t('en', 'note.medicines')}</Label>
        {draft.medicines.map((medicine, index) => (
          <Card key={index} className="py-4 shadow-none">
            <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {MEDICINE_FIELDS.map(([key, label]) => (
                <div key={key} className="space-y-1.5">
                  <Label htmlFor={`m${index}-${key}`} className="text-xs text-muted-foreground">
                    {t('en', label)}
                  </Label>
                  <Input
                    id={`m${index}-${key}`}
                    value={medicine[key]}
                    placeholder={key === 'name' ? undefined : t('en', 'note.notSpecified')}
                    onChange={(e) => setMedicine(index, key, e.target.value)}
                  />
                </div>
              ))}
              <div className="flex flex-wrap gap-x-4 gap-y-2 sm:col-span-2 lg:col-span-4">
                {MEDICINE_TICKS.map((key) => (
                  <Label key={key} className="flex items-center gap-2 font-normal">
                    <Checkbox checked={medicine[key]} onCheckedChange={(checked) => setMedicine(index, key, checked === true)} />
                    {t('en', `patient.${key}`)}
                  </Label>
                ))}
              </div>
              <div className="sm:col-span-2 lg:col-span-4">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  onClick={() => set('medicines', draft.medicines.filter((_, i) => i !== index))}
                >
                  <Trash2 />
                  {t('en', 'note.remove')}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
        <Button type="button" variant="outline" size="sm" onClick={() => set('medicines', [...draft.medicines, EMPTY_MEDICINE])}>
          <Plus />
          {t('en', 'note.addMedicine')}
        </Button>
      </div>

      <div className="space-y-2">
        <Label htmlFor="advice">{t('en', 'note.advice')}</Label>
        <Textarea id="advice" rows={3} value={draft.advice} onChange={(e) => set('advice', e.target.value)} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="warnings">{t('en', 'note.warningSigns')}</Label>
          <Input id="warnings" value={draft.warningSigns.join(', ')} onChange={(e) => set('warningSigns', toList(e.target.value))} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="followup">{t('en', 'note.followUp')}</Label>
          <Input id="followup" type="date" value={draft.followUpDate} onChange={(e) => set('followUpDate', e.target.value)} />
        </div>
      </div>

      <Button type="submit" variant="outline" disabled={busy}>
        <Save />
        {t('en', 'consult.save')}
      </Button>
    </form>
  );
}
