import { describe, expect, it } from 'vitest';
import * as q from '@/lib/db/queries';
import { dashboardSummary } from '@/lib/db/queries';
import { DEMO } from '@/seed/demo-data';

describe('dashboardSummary', () => {
  it('returns pending reviews, open alerts and recent patients for the doctor', async () => {
    const doctor = await q.findDoctorByEmail(DEMO.doctor.email);
    const summary = await dashboardSummary(doctor.id);
    expect(Array.isArray(summary.pendingReviews)).toBe(true);
    expect(Array.isArray(summary.openAlerts)).toBe(true);
    expect(Array.isArray(summary.recentPatients)).toBe(true);
    // The seed has one draft consultation and one unacknowledged alert for this doctor.
    expect(summary.pendingReviews.length).toBeGreaterThan(0);
    expect(summary.openAlerts.length).toBeGreaterThan(0);
  });
});
