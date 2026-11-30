// Maps a follow-up status to a badge style + i18n key. Shared by the dashboard list and
// the patient-detail badge so the two never drift.
export const FOLLOWUP_BADGE = {
  overdue: { className: 'bg-destructive text-white', label: 'followup.overdue' },
  today: { className: 'bg-[color:var(--warning)] text-[color:var(--warning-foreground)]', label: 'followup.today' },
  upcoming: { className: 'bg-secondary text-secondary-foreground', label: 'followup.upcoming' },
};
