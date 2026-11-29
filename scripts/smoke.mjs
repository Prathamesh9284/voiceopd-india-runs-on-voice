// End-to-end check against a running server (default http://localhost:3000).
// Uses typed input, so it works with no keys and no microphone.
const base = process.argv[2] ?? 'http://localhost:3000';
let cookies = '';

async function call(path, { method = 'POST', json, form } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { ...(json ? { 'Content-Type': 'application/json' } : {}), cookie: cookies },
    body: json ? JSON.stringify(json) : form,
  });
  const setCookies = res.headers.getSetCookie();
  if (setCookies.length) cookies = setCookies.map((c) => c.split(';')[0]).join('; ');
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${JSON.stringify(data)}`);
  return data;
}

const typed = (text) => {
  const form = new FormData();
  form.append('text', text);
  return form;
};

const check = (condition, message) => {
  if (!condition) throw new Error(`FAILED: ${message}`);
  console.log(`✓ ${message}`);
};

const login = await fetch(`${base}/login`);
check(login.ok && (await login.text()).includes('VoiceOPD'), 'login page shows the app');

await call('/api/auth/login', { json: { email: 'doctor@demo.voiceopd', password: 'demo1234' } });
const { patients } = await call('/api/patients', { method: 'GET' });
check(patients.length > 0, 'demo patients are seeded');

const patient = patients[0];
const consultation = await call('/api/consultations', { json: { patientId: patient.id } });
const drafted = await call(`/api/consultations/${consultation.id}/recording`, {
  form: typed('Doctor: viral fever. Take paracetamol 650 twice a day after food for three days. Come back if breathless.'),
});
check(drafted.processing === 'ready' && drafted.draftNote, 'consultation is drafted');

const approved = await call(`/api/consultations/${consultation.id}/approve`);
check(approved.status === 'approved', 'note is approved');

cookies = '';
await call(`/api/p/${consultation.linkToken}/verify`, { json: { digits: patient.phone.replace(/\D/g, '').slice(-4) } });
const view = await call(`/api/p/${consultation.linkToken}`, { method: 'GET' });
check(view.explanation.text.length > 0, 'patient sees the explanation');

const history = await call('/api/p/history', { method: 'GET' });
const visitTokens = history.doctors.flatMap((d) => d.visits.map((v) => v.token));
check(visitTokens.includes(consultation.linkToken), 'the visit is listed in My visits');

const warning = await call(`/api/p/${consultation.linkToken}/ask`, { form: typed('I have chest pain') });
check(warning.outcome === 'warning', 'warning sign triggers the seek-care reply');

console.log('Smoke test passed.');
