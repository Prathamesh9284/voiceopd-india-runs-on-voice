// Demo content for keyless runs and judges. Edit freely; it is only loaded into an empty database.
const daysFromNow = (n) => new Date(Date.now() + n * 86400000);
const inDays = (n) => daysFromNow(n).toISOString().slice(0, 10);

export const DEMO = {
  doctor: { name: 'Dr. Asha Rao', email: 'doctor@demo.voiceopd', password: 'demo1234' },
  secondDoctor: { name: 'Dr. Vikram Shah', email: 'doctor2@demo.voiceopd', password: 'demo1234' },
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
  // createdAt spread across recent days so the patient's check-in streak is visible.
  diary: [
    { transcript: 'Sugar was 160 this morning.', summary: 'Morning sugar was 160.', flags: { missedDose: false, worsening: false }, createdAt: daysFromNow(-1) },
    { transcript: 'I missed the night tablet yesterday.', summary: 'Missed the night dose yesterday.', flags: { missedDose: true, worsening: false }, createdAt: daysFromNow(-2) },
    { transcript: 'Walked for thirty minutes today, feeling good.', summary: 'Walked 30 minutes; feeling well.', flags: { missedDose: false, worsening: false }, createdAt: daysFromNow(-4) },
    { transcript: 'Sugar was a little high after dinner.', summary: 'Slightly high post-dinner sugar.', flags: { missedDose: false, worsening: false }, createdAt: daysFromNow(-6) },
  ],
  pendingQuestion: 'Can I eat rice at night?',
  // Earlier visits for the diabetes patient, so "My visits" shows two doctors.
  pastVisits: () => [
    {
      doctor: 'doctor',
      linkToken: 'demo-history-asha',
      visitedAt: daysFromNow(-30),
      transcript: 'Doctor: Your sugar is high; this is type 2 diabetes. Start metformin 500 at night after food for one month. Cut down on sweets. See me in one month.',
      note: {
        diagnosis: 'Type 2 diabetes, new diagnosis',
        icd10: ['E11.9'],
        medicines: [{ name: 'Metformin 500 mg', dose: '1 tablet', timing: 'at night after food', duration: '1 month' }],
        advice: 'Cut down on sweets and sugary drinks.',
        warningSigns: ['sugar below 70'],
        followUpDate: inDays(0),
      },
    },
    {
      doctor: 'secondDoctor',
      linkToken: 'demo-history-vikram',
      visitedAt: daysFromNow(-75),
      transcript: 'Doctor: Sneezing and a runny nose every morning is allergic rhinitis. Take cetirizine 10 at night for five days. Avoid dust.',
      note: {
        diagnosis: 'Allergic rhinitis',
        icd10: ['J30.9'],
        medicines: [{ name: 'Cetirizine 10 mg', dose: '1 tablet', timing: 'at night', duration: '5 days' }],
        advice: 'Avoid dust and keep windows closed in the morning.',
        warningSigns: ['difficulty breathing'],
        followUpDate: null,
      },
    },
  ],
  // Extra approved visits for the fever patient (Ramesh) with Dr. Asha, spread across the
  // last ~14 days, so the dashboard charts and the "upcoming follow-ups" list have real
  // history — including one overdue follow-up. Kept separate from pastVisits() (which
  // builds the diabetes patient's cross-doctor "My visits" story) so neither drifts.
  chartHistory: () => [
    {
      linkToken: 'demo-chart-bp',
      visitedAt: daysFromNow(-2),
      transcript: 'Doctor: Your blood pressure is a little high. Start amlodipine 5 mg once in the morning. Reduce salt. Review in two days.',
      note: {
        diagnosis: 'Hypertension, newly started',
        icd10: ['I10'],
        medicines: [{ name: 'Amlodipine 5 mg', dose: '1 tablet', timing: 'in the morning', duration: 'ongoing' }],
        advice: 'Reduce salt and check your blood pressure when you can.',
        warningSigns: ['severe headache', 'chest pain'],
        followUpDate: inDays(-2),
      },
    },
    {
      linkToken: 'demo-chart-cough',
      visitedAt: daysFromNow(-6),
      transcript: 'Doctor: The cough is settling. Continue steam inhalation and finish the syrup. Come back in one week if it is not fully gone.',
      note: {
        diagnosis: 'Resolving upper respiratory infection',
        icd10: ['J06.9'],
        medicines: [{ name: 'Cough syrup', dose: '10 ml', timing: 'twice a day', duration: '5 days' }],
        advice: 'Steam inhalation twice a day; warm fluids.',
        warningSigns: ['breathless', 'high fever'],
        followUpDate: inDays(1),
      },
    },
    {
      linkToken: 'demo-chart-acidity',
      visitedAt: daysFromNow(-11),
      transcript: 'Doctor: Acidity from irregular meals. Take pantoprazole 40 before breakfast for two weeks and eat on time.',
      note: {
        diagnosis: 'Acid peptic disease',
        icd10: ['K30'],
        medicines: [{ name: 'Pantoprazole 40 mg', dose: '1 tablet', timing: 'before breakfast', duration: '2 weeks' }],
        advice: 'Eat meals on time; avoid spicy and oily food.',
        warningSigns: ['black stools', 'vomiting blood'],
        followUpDate: inDays(5),
      },
    },
  ],
};

export const DEMO_PATIENT_DIGITS = DEMO.patients.find((p) => p.key === 'diabetes').phone.slice(-4);

// Used by the "Fill sample patient" button so judges don't have to type.
export const SAMPLE_PATIENTS = [
  { name: 'Lakshmi Iyer', phone: '9000012345', language: 'en' },
  { name: 'Mohammed Arif', phone: '9000023456', language: 'en' },
  { name: 'Geeta Sharma', phone: '9000034567', language: 'en' },
];
