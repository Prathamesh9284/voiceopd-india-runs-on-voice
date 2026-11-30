import { phoneKey } from './phone';

const digitsOf = (value) => value.replace(/\D/g, '');

// Digits worth comparing from what the doctor typed: "+91 98…" means the number starts "98…".
function typedDigits(query) {
  const digits = digitsOf(query);
  return /^\s*(\+|00)91/.test(query) || digits.length > 10 ? digits.replace(/^(00)?91/, '') : digits;
}

// Live, partial match while the doctor types. Every word of the search must appear in the name
// ("sav sha" finds Savitri Sharma), or the typed digits must appear in the number, however it
// is written ("98765 4", "+91 98765", "43210").
export function matchesPatient(patient, query) {
  const text = query.trim().toLowerCase();
  if (!text) return true;
  const name = patient.name.toLowerCase();
  if (text.split(/\s+/).every((word) => name.includes(word))) return true;
  if (/[a-z]/.test(text)) return false;
  if (!/\d/.test(text)) return text === '+'; // just "+" so far: the number is still coming
  // Only the country code typed so far ("+91"): every number still fits.
  return phoneKey(patient.phone).includes(typedDigits(text));
}

// What a search that found nobody pre-fills in the Add patient form.
export function prefillFromSearch(query) {
  const text = query.trim();
  return /^[+\d][\d\s-]*$/.test(text) ? { phone: text } : { name: text };
}
