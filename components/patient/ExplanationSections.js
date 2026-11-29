import { CalendarCheck, Lightbulb, Pill, ShieldAlert, Stethoscope } from 'lucide-react';
import DoseChart from '@/components/patient/DoseChart';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { hasSchedule } from '@/lib/domain/explanation';
import { t } from '@/lib/i18n';

function Section({ icon: Icon, title, children }) {
  return (
    <section className="space-y-2">
      <h3 className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <Icon className="size-4 text-primary" />
        {title}
      </h3>
      {children}
    </section>
  );
}

// Explanations approved before sections existed only have the spoken text.
export default function ExplanationSections({ explanation, lang }) {
  const { sections, text, schedule = [] } = explanation;
  if (!sections) return <p className="leading-relaxed">{text}</p>;

  return (
    <div className="space-y-5">
      {sections.diagnosis && (
        <Section icon={Stethoscope} title={t(lang, 'patient.diagnosis')}>
          <p className="leading-relaxed">{sections.diagnosis}</p>
        </Section>
      )}

      {(sections.medicines.length > 0 || sections.followUp) && (
        <Section icon={Pill} title={t(lang, 'patient.medicines')}>
          <ul className="divide-y rounded-md border">
            {sections.medicines.map((m, index) => (
              <li key={index} className="space-y-2 p-3">
                <div className="space-y-0.5">
                  <p className="font-medium">{m.name}</p>
                  {m.instructions && <p className="text-sm text-muted-foreground">{m.instructions}</p>}
                </div>
                {schedule[index] && hasSchedule(schedule[index]) && <DoseChart medicine={schedule[index]} lang={lang} />}
              </li>
            ))}
          </ul>
          {sections.followUp && (
            <p className="flex items-center gap-2 pt-1 text-sm font-medium">
              <CalendarCheck className="size-4 text-primary" />
              {sections.followUp}
            </p>
          )}
        </Section>
      )}

      {sections.advice && (
        <>
          <Separator />
          <Section icon={Lightbulb} title={t(lang, 'patient.advice')}>
            <p className="leading-relaxed">{sections.advice}</p>
          </Section>
        </>
      )}

      {sections.warningSigns.length > 0 && (
        <Alert variant="destructive">
          <ShieldAlert />
          <AlertTitle className="line-clamp-none">{t(lang, 'patient.warningSigns')}</AlertTitle>
          <AlertDescription>
            <ul className="list-disc pl-4">
              {sections.warningSigns.map((sign) => (
                <li key={sign}>{sign}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
