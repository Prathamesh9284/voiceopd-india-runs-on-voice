import { getConfig } from '@/lib/config/app.config';

// The clinic's calendar day, not UTC's: in India UTC still says "yesterday" until 5:30 AM,
// which would put "come back after 2 days" one day early.
export function clinicToday(now = new Date(), timeZone = getConfig().clinic.timeZone) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'long' })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, weekday: parts.weekday };
}

// Calendar arithmetic on YYYY-MM-DD strings, free of any timezone.
export function addDays(date, days) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// The AI reports a spoken interval ("after 2 days", "next Monday") as a day count and the
// date is worked out here, because language models are unreliable at date arithmetic.
// The count is dropped from the result so it never reaches the stored note.
export function resolveFollowUp({ followUpInDays, ...note }, today) {
  const raw = String(followUpInDays ?? '').trim();
  if (!/^\d{1,3}$/.test(raw)) return note;
  return { ...note, followUpDate: addDays(today, Number(raw)) };
}
