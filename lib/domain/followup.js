// Pure follow-up classification. Dates are YYYY-MM-DD strings (what <input type="date">
// stores), compared lexically — valid because ISO date strings sort chronologically.
// `today` defaults to the local date so callers can omit it; pass it in tests.
export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function followUpStatus(date, today = todayIso()) {
  if (!date) return null;
  if (date < today) return 'overdue';
  if (date === today) return 'today';
  return 'upcoming';
}
