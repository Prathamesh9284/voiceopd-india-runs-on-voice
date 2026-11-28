// Demo content for keyless runs and judges. Edit freely; it is only loaded into an empty database.
const inDays = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

export const DEMO = {
  doctor: { name: 'Dr. Asha Rao', email: 'doctor@demo.voiceopd', password: 'demo1234' },
  patientLinkToken: 'demo-patient-link',
  patients: [
    { key: 'fever', name: 'Ramesh Kumar', phone: '9123456789', language: 'hi', abhaNumber: '' },
    { key: 'diabetes', name: 'Sunita Devi', phone: '9876543210', language: 'en', abhaNumber: '91-1234-5678-9012' },
  ],
  feverTranscript:
    'Doctor: What brings you in today? Patient: Fever and body ache for three days. ' +
    'Doctor: This looks like a viral fever. Take paracetamol 650 twice a day after food for three days. ' +
    'Drink plenty of water and rest. Come back immediately if the fever goes above 102 or you feel breathless. ' +
    'See me again in three days.',
  feverNote: () => ({
    diagnosis: 'Viral fever',
    icd10: ['B34.9'],
    medicines: [{ name: 'Paracetamol 650 mg', dose: '1 tablet', timing: 'twice a day after food', duration: '3 days' }],
    advice: 'Drink plenty of water and rest.',
    warningSigns: ['fever above 102', 'breathless'],
    followUpDate: inDays(3),
  }),
  diabetesTranscript:
    'Doctor: Your sugar is still high. Continue metformin 500 in the morning and at night after food for one month. ' +
    'Avoid sweets and sugary drinks, and walk for thirty minutes every day. ' +
    'If your sugar goes below 70 or you feel dizzy, come back immediately. See me in one month.',
  diabetesNote: () => ({
    diagnosis: 'Type 2 diabetes, follow-up',
    icd10: ['E11.9'],
    medicines: [{ name: 'Metformin 500 mg', dose: '1 tablet', timing: 'morning and night after food', duration: '1 month' }],
    advice: 'Avoid sweets and sugary drinks. Walk for 30 minutes every day.',
    warningSigns: ['sugar below 70', 'dizzy'],
    followUpDate: inDays(30),
  }),
  diary: [
    { transcript: 'Sugar was 160 this morning.', summary: 'Morning sugar was 160.', flags: { missedDose: false, worsening: false } },
    { transcript: 'I missed the night tablet yesterday.', summary: 'Missed the night dose yesterday.', flags: { missedDose: true, worsening: false } },
  ],
  pendingQuestion: 'Can I eat rice at night?',
};

export const DEMO_PATIENT_DIGITS = DEMO.patients.find((p) => p.key === 'diabetes').phone.slice(-4);

// Used by the "Fill sample patient" button so judges don't have to type.
export const SAMPLE_PATIENTS = [
  { name: 'Lakshmi Iyer', phone: '9000012345', language: 'en' },
  { name: 'Mohammed Arif', phone: '9000023456', language: 'en' },
  { name: 'Geeta Sharma', phone: '9000034567', language: 'en' },
];
