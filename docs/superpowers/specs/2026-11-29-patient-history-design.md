# Patient visit history — design

## Goal

A patient can see every approved visit in one place, grouped by doctor, and open any visit to listen again, without searching their messages for old links.

## Identity

- A patient is identified by their **phone number**, normalised as the last 10 digits (`phoneKey` in `lib/domain/phone.js`).
- Every approved consultation whose patient record has the same `phoneKey` belongs to that person's history, across all doctors.

## Sign-in

- The 4-digit check on any visit link is unchanged. Wrong digits still lock that link.
- On success, the `vo_patient` cookie stores `{ kind: 'patient', phone: phoneKey }` instead of the single link token. Its lifetime is still `safety.patientSessionHours`.
- `requirePatientSession()` in `lib/auth/patient.js` returns the `phoneKey` or throws `verify_required` (401).
- The pipeline checks access, not the route: `approvedContext(token, phone)` throws `verify_required` when the link's patient phone doesn't match the session phone. So one session opens every link for that phone, and never a link for another phone.

## History page

- **Route:** `/p`, a stable address the patient can bookmark or add to the home screen.
  - Signed in: shows "My visits".
  - Not signed in: shows "Open any link your clinic sent you".
- **API:** `GET /api/p/history` returns `{ patientName, language, doctors: [{ doctorName, visits: [{ token, visitedAt, diagnosis }] }] }`.
  - Only approved consultations are included.
  - Doctors are ordered by most recent visit; visits are newest first.
- **UI:** a shadcn Accordion with one item per doctor.
  - Heading: doctor name plus visit count. The first doctor starts open.
  - Rows: date and time plus diagnosis.
  - Each row links to `/p/<token>`.
- **Visit page:** a "My visits" button at the top links to `/p`.

## Data

- New query: `listApprovedVisitsByPhone(phoneKey)`. It joins consultations, patients and doctors, matching on `right(regexp_replace(phone, '\D', '', 'g'), 10)`. This works on both Postgres and PGlite.
- No schema change.

## Demo seed

- Add a second doctor, Dr. Vikram Shah (`doctor2@demo.voiceopd` / `demo1234`), with an approved past visit for Sunita Devi (same phone).
- Add an older approved visit for Sunita with Dr. Asha Rao.
- The seed still only loads into an empty database.

## Tests

- Both tests use the PGlite pipeline.
- The history lists only approved visits for the session phone, grouped by doctor.
- Opening a link for a different phone with that session throws `verify_required`.
