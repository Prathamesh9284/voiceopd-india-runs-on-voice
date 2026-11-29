import { describe, expect, it } from 'vitest';
import * as q from '@/lib/db/queries';
import { DEMO } from '@/seed/demo-data';

describe('searchPatients', () => {
  it("finds a doctor's patient by partial name, scoped to that doctor", async () => {
    const doctor = await q.findDoctorByEmail(DEMO.doctor.email);
    const all = await q.listPatients(doctor.id);
    const name = all[0].name.split(' ')[0];
    const hits = await q.searchPatients(doctor.id, name.slice(0, 3));
    expect(hits.some((p) => p.id === all[0].id)).toBe(true);
  });
  it('returns nothing for a blank query', async () => {
    const doctor = await q.findDoctorByEmail(DEMO.doctor.email);
    expect(await q.searchPatients(doctor.id, '  ')).toEqual([]);
  });
});
