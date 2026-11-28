'use client';

import { useState, useSyncExternalStore } from 'react';
import NoteEditor from '@/components/doctor/NoteEditor';
import Recorder from '@/components/Recorder';
import { Badge, Button, Card, ErrorText, STATUS_TONE } from '@/components/ui';
import { api, inputForm } from '@/lib/client/api';
import { fillTemplate } from '@/lib/domain/template';
import { whatsappUrl } from '@/lib/domain/whatsapp';
import { t } from '@/lib/i18n';

const noSubscription = () => () => {};

export default function ConsultWorkspace({ initial, patient, features, clinic }) {
  const [consultation, setConsultation] = useState(initial);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  // The share link needs the browser's origin; the server render has none.
  const origin = useSyncExternalStore(noSubscription, () => window.location.origin, () => '');
  const base = `/api/consultations/${consultation.id}`;

  // Runs a server action; on failure reloads the record so a "failed" state with Retry is shown.
  async function run(kind, request) {
    setBusy(kind);
    setError('');
    try {
      setConsultation(await request());
    } catch (err) {
      setError(err.message);
      setConsultation(await api(base, { method: 'GET' }).catch(() => consultation));
    } finally {
      setBusy('');
    }
  }

  const record = (input) => run('processing', () => api(`${base}/recording`, { form: inputForm(input) }));
  const link = `${origin}/p/${consultation.linkToken}`;
  const message = fillTemplate(clinic.whatsappMessage, { name: patient.name, clinic: clinic.name, link });
  const markSent = () => api(`${base}/sent`).then(setConsultation).catch((err) => setError(err.message));
  const { processing, status, draftNote, approvedNote } = consultation;
  const needsRecording = processing === 'awaiting_audio' || (processing === 'failed' && !consultation.transcript && !consultation.audioRef);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">{t('en', 'consult.title', { name: patient.name })}</h1>
        <Badge tone={STATUS_TONE[status]}>{t('en', `status.${status}`)}</Badge>
      </div>
      <ErrorText>{error}</ErrorText>

      {busy === 'processing' && <Card>{t('en', 'consult.processing')}</Card>}

      {needsRecording && busy !== 'processing' && <Recorder onRecorded={record} busy={Boolean(busy)} />}

      {processing === 'failed' && !needsRecording && !busy && (
        <Card className="space-y-2 bg-red-50">
          <p>{t('en', 'consult.failed', { error: consultation.lastError })}</p>
          <div className="flex gap-2">
            <Button onClick={() => run('processing', () => api(`${base}/retry`))}>{t('en', 'consult.retry')}</Button>
          </div>
          <Recorder onRecorded={record} label={t('en', 'consult.recordAgain')} busy={Boolean(busy)} />
        </Card>
      )}

      {processing === 'ready' && draftNote && (
        <Card className="space-y-4">
          {consultation.aiNotice === 'ai_mock' && <p className="rounded-lg bg-amber-50 p-2 text-sm">{t('en', 'consult.aiMock')}</p>}
          {status === 'draft' && approvedNote && <p className="rounded-lg bg-amber-50 p-2 text-sm">{t('en', 'consult.pendingReapproval')}</p>}
          <NoteEditor
            key={JSON.stringify(draftNote)}
            note={draftNote}
            showIcd10={features.icd10}
            busy={Boolean(busy)}
            onSave={(note) => run('saving', () => api(`${base}/note`, { method: 'PATCH', json: { note } }))}
          />
          {features.voiceEdit && (
            <div className="space-y-2 border-t pt-3">
              <p className="text-sm font-medium">{t('en', 'consult.editByVoice')}</p>
              <Recorder
                label={t('en', 'consult.editByVoice')}
                busy={Boolean(busy)}
                onRecorded={(input) => run('editing', () => api(`${base}/voice-edit`, { form: inputForm(input) }))}
              />
            </div>
          )}
          {status === 'draft' && (
            <Button className="w-full" disabled={Boolean(busy)} onClick={() => run('approving', () => api(`${base}/approve`))}>
              {busy === 'approving' ? t('en', 'consult.approving') : t('en', 'consult.approve')}
            </Button>
          )}
        </Card>
      )}

      {status !== 'draft' && features.whatsappShare && (
        <Card className="space-y-2">
          <p className="font-medium">{t('en', 'consult.share')}</p>
          <div className="flex flex-wrap gap-2">
            <a href={whatsappUrl(patient.phone, message)} target="_blank" rel="noreferrer" onClick={markSent}>
              <Button>{t('en', 'consult.whatsapp')}</Button>
            </a>
            <Button
              variant="secondary"
              onClick={async () => {
                await navigator.clipboard.writeText(link);
                setCopied(true);
                markSent();
              }}
            >
              {copied ? t('en', 'consult.copied') : t('en', 'consult.copyLink')}
            </Button>
          </div>
          <p className="break-all text-xs text-slate-500">{link}</p>
        </Card>
      )}

      {consultation.lockedAt && (
        <Card className="space-y-2 bg-red-50">
          <p>{t('en', 'consult.locked')}</p>
          <Button variant="secondary" onClick={() => run('unlocking', () => api(`${base}/unlock`))}>
            {t('en', 'consult.unlock')}
          </Button>
        </Card>
      )}
    </div>
  );
}
