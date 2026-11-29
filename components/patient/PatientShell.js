import { Mic } from 'lucide-react';

export default function PatientShell({ action, children }) {
  return (
    <main className="mx-auto w-full max-w-lg space-y-4 px-4 py-6">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-semibold">
          <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Mic className="size-4" />
          </span>
          VoiceOPD
        </div>
        {action}
      </div>
      {children}
    </main>
  );
}
