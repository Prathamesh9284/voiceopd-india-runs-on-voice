// The last visit link this device verified, so "My visits" can ask for the phone digits
// without the patient finding the link again. Browser storage can be unavailable
// (private mode, blocked site data); the page then simply asks them to open a link.
const KEY = 'voiceopd:last-visit';

export function rememberVisit(token) {
  try {
    localStorage.setItem(KEY, token);
  } catch {
    // Not remembered; nothing else depends on it.
  }
}

export function lastVisit() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}
