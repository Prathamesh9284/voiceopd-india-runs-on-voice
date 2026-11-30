'use client';

import { Loader2, UserPlus, Wand2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { api } from '@/lib/client/api';
import { t } from '@/lib/i18n';

// Controlled by the patients tab, which can open it pre-filled from a search that found nobody.
export default function AddPatientForm({ open, onOpenChange: setOpen, prefill = {}, languages, samples }) {
  const router = useRouter();
  const empty = { name: '', phone: '', language: languages[0].code, abhaNumber: '', consent: false };
  const [form, setForm] = useState({ ...empty, ...prefill });
  const [busy, setBusy] = useState(false);
  const set = (key) => (value) => setForm((current) => ({ ...current, [key]: value }));
  const fromInput = (key) => (event) => set(key)(event.target.value);

  function fillSample() {
    const sample = samples[Math.floor(Math.random() * samples.length)];
    const language = languages.some((l) => l.code === sample.language) ? sample.language : languages[0].code;
    setForm({ ...empty, ...sample, language, consent: true });
  }

  // Not closable while saving; the parent remounts the form, so a reopened dialog starts fresh.
  function onOpenChange(next) {
    if (!busy) setOpen(next);
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    try {
      const patient = await api('/api/patients', { json: form });
      router.push(`/patients/${patient.id}`);
    } catch (err) {
      toast.error(err.message);
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button className="self-start">
          <UserPlus />
          {t('en', 'patients.add')}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{t('en', 'patients.add')}</DialogTitle>
          <DialogDescription>{t('en', 'patients.addHint')}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">{t('en', 'patients.name')}</Label>
              <Input id="name" value={form.name} onChange={fromInput('name')} required autoFocus={!prefill.name} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">{t('en', 'patients.phone')}</Label>
              <Input id="phone" type="tel" inputMode="tel" value={form.phone} onChange={fromInput('phone')} required autoFocus={Boolean(prefill.name)} />
            </div>
            <div className="space-y-2">
              <Label>{t('en', 'patients.language')}</Label>
              <Select value={form.language} onValueChange={set('language')}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {languages.map((l) => (
                    <SelectItem key={l.code} value={l.code}>
                      {l.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="abha">{t('en', 'patients.abha')}</Label>
              <Input id="abha" value={form.abhaNumber} onChange={fromInput('abhaNumber')} />
            </div>
            <div className="flex items-start gap-3 sm:col-span-2">
              <Checkbox id="consent" checked={form.consent} onCheckedChange={(checked) => set('consent')(checked === true)} />
              <Label htmlFor="consent" className="leading-snug font-normal">
                {t('en', 'patients.consent')}
              </Label>
            </div>
          </div>
          <DialogFooter className="sm:justify-between">
            <Button type="button" variant="outline" size="sm" onClick={fillSample} disabled={busy}>
              <Wand2 />
              {t('en', 'patients.fillSample')}
            </Button>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <DialogClose asChild>
                <Button type="button" variant="ghost" disabled={busy}>
                  {t('en', 'common.cancel')}
                </Button>
              </DialogClose>
              <Button type="submit" disabled={busy || !form.consent}>
                {busy && <Loader2 className="animate-spin" />}
                {t('en', 'patients.save')}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
