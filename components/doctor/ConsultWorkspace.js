'use client';

import { CircleAlert, Copy, Info, Lock, MessageCircle, RotateCcw, ShieldCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useSyncExternalStore } from 'react';
import { toast } from 'sonner';
import NoteEditor from '@/components/doctor/NoteEditor';
import ProcessingStepper from '@/components/doctor/ProcessingStepper';
import StatusBadge from '@/components/doctor/StatusBadge';
import Recorder from '@/components/Recorder';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { api, inputForm } from '@/lib/client/api';
import { fillTemplate } from '@/lib/domain/template';
import { whatsappUrl } from '@/lib/domain/whatsapp';
import { t } from '@/lib/i18n';

const noSubscription = () => () => {};

export default function ConsultWorkspace({ initial, patient, features, clinic }) {
  const [consultation, setConsultation] = useState(initial);
  const [busy, setBusy] = useState('');
  // Opens right after approval so the doctor shares in one step, then lands back on the patient.
  const [shareOpen, setShareOpen] = useState(false);
  const router = useRouter();
  // The share link needs the browser's origin; the server render has none.
  const origin = useSyncExternalStore(noSubscription, () => window.location.origin, () => '');
  const base = `/api/consultations/${consultation.id}`;

  // Runs a server action; on failure reloads the record so a "failed" state with Retry is shown.
  async function run(kind, request, successMessage) {
    setBusy(kind);
    try {
      setConsultation(await request());
      if (successMessage) toast.success(successMessage);
      if (kind === 'approving' && features.whatsappShare) setShareOpen(true);
    } catch (err) {
      toast.error(err.message);
      setConsultation(await api(base, { method: 'GET' }).catch(() => consultation));
    } finally {
      setBusy('');
    }
  }

  const record = (input) => run('processing', () => api(`${base}/recording`, { form: inputForm(input) }));
  const link = `${origin}/p/${consultation.linkToken}`;
  const message = fillTemplate(clinic.whatsappMessage, { name: patient.name, clinic: clinic.name, link });
  const markSent = () => api(`${base}/sent`).then(setConsultation).catch((err) => toast.error(err.message));
  const backToPatients = () => router.push('/patients');
  const copyLink = async () => {
    await navigator.clipboard.writeText(link);
    toast.success(t('en', 'consult.copied'));
    markSent();
  };
  const { processing, status, draftNote, approvedNote } = consultation;
  const needsRecording = processing === 'awaiting_audio' || (processing === 'failed' && !consultation.transcript && !consultation.audioRef);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-2xl font-semibold tracking-tight">{t('en', 'consult.title', { name: patient.name })}</h1>
        <StatusBadge status={status} />
      </div>

      {busy === 'processing' && (
        <Card>
          <CardHeader>
            <CardTitle>{t('en', 'consult.processing')}</CardTitle>
          </CardHeader>
          <CardContent>
            <ProcessingStepper processing={processing === 'awaiting_audio' ? 'recorded' : processing} />
          </CardContent>
        </Card>
      )}

      {needsRecording && busy !== 'processing' && (
        <Card>
          <CardHeader>
            <CardTitle>{t('en', 'consult.recordTitle')}</CardTitle>
            <CardDescription>{t('en', 'consult.recordHint')}</CardDescription>
          </CardHeader>
          <CardContent>
            <Recorder onRecorded={record} busy={Boolean(busy)} />
          </CardContent>
        </Card>
      )}

      {processing === 'failed' && !needsRecording && !busy && (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>{t('en', 'consult.failedTitle')}</AlertTitle>
          <AlertDescription className="space-y-3">
            <p>{consultation.lastError}</p>
            <Button variant="outline" onClick={() => run('processing', () => api(`${base}/retry`))}>
              <RotateCcw />
              {t('en', 'consult.retry')}
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {processing === 'ready' && draftNote && (
        <Card>
          <CardHeader>
            <CardTitle>{t('en', 'consult.noteTitle')}</CardTitle>
            <CardDescription>{t('en', 'consult.noteHint')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {consultation.aiNotice === 'ai_mock' && (
              <Alert>
                <Info />
                <AlertDescription>{t('en', 'consult.aiMock')}</AlertDescription>
              </Alert>
            )}
            {status === 'draft' && approvedNote && (
              <Alert>
                <Info />
                <AlertDescription>{t('en', 'consult.pendingReapproval')}</AlertDescription>
              </Alert>
            )}
            <NoteEditor
              key={JSON.stringify(draftNote)}
              note={draftNote}
              showIcd10={features.icd10}
              busy={Boolean(busy)}
              onSave={(note) => run('saving', () => api(`${base}/note`, { method: 'PATCH', json: { note } }), t('en', 'consult.saved'))}
            />
            {features.voiceEdit && (
              <>
                <Separator />
                <div className="space-y-2">
                  <p className="text-sm font-medium">{t('en', 'consult.editByVoice')}</p>
                  <p className="text-sm text-muted-foreground">{t('en', 'consult.editByVoiceHint')}</p>
                  <Recorder
                    size="sm"
                    label={t('en', 'consult.editByVoice')}
                    busy={Boolean(busy)}
                    onRecorded={(input) => run('editing', () => api(`${base}/voice-edit`, { form: inputForm(input) }))}
                  />
                </div>
              </>
            )}
          </CardContent>
          {status === 'draft' && (
            <CardFooter className="mt-2 border-t pt-6">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button size="lg" className="w-full" disabled={Boolean(busy)}>
                    <ShieldCheck />
                    {busy === 'approving' ? t('en', 'consult.approving') : t('en', 'consult.approve')}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>{t('en', 'consult.approveConfirmTitle')}</AlertDialogTitle>
                    <AlertDialogDescription>{t('en', 'consult.approveConfirmBody')}</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>{t('en', 'common.cancel')}</AlertDialogCancel>
                    <AlertDialogAction onClick={() => run('approving', () => api(`${base}/approve`), t('en', 'consult.approved'))}>
                      {t('en', 'consult.approve')}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </CardFooter>
          )}
        </Card>
      )}

      {status !== 'draft' && features.whatsappShare && (
        <Card>
          <CardHeader>
            <CardTitle>{t('en', 'consult.share')}</CardTitle>
            <CardDescription className="break-all">{link}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 sm:flex-row">
            <Button asChild>
              <a href={whatsappUrl(patient.phone, message)} target="_blank" rel="noreferrer" onClick={markSent}>
                <MessageCircle />
                {t('en', 'consult.whatsapp')}
              </a>
            </Button>
            <Button variant="outline" onClick={copyLink}>
              <Copy />
              {t('en', 'consult.copyLink')}
            </Button>
          </CardContent>
        </Card>
      )}

      <Dialog open={shareOpen} onOpenChange={(open) => !open && backToPatients()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('en', 'consult.shareDialogTitle', { name: patient.name })}</DialogTitle>
            <DialogDescription>{t('en', 'consult.shareDialogHint')}</DialogDescription>
          </DialogHeader>
          <p className="rounded-md border bg-muted/50 px-3 py-2 font-mono text-xs break-all">{link}</p>
          <DialogFooter>
            <Button variant="outline" onClick={copyLink}>
              <Copy />
              {t('en', 'consult.copyLink')}
            </Button>
            <Button asChild>
              {/* Sending is the last step: mark it sent, open WhatsApp in a new tab, return to the patient. */}
              <a
                href={whatsappUrl(patient.phone, message)}
                target="_blank"
                rel="noreferrer"
                onClick={() => {
                  markSent();
                  backToPatients();
                }}
              >
                <MessageCircle />
                {t('en', 'consult.whatsapp')}
              </a>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {consultation.lockedAt && (
        <Alert variant="destructive">
          <Lock />
          <AlertTitle>{t('en', 'consult.locked')}</AlertTitle>
          <AlertDescription>
            <Button variant="outline" onClick={() => run('unlocking', () => api(`${base}/unlock`))}>
              {t('en', 'consult.unlock')}
            </Button>
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
