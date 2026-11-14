import test from 'node:test';
import assert from 'node:assert/strict';

import { portalExpiryDate, sanitizePortalCard } from '../src/lib/portal.js';

test('sanitizePortalCard strips contact details and internal fields', () => {
  const card = sanitizePortalCard({
    yearName: '2026/2027',
    termName: 'Term 1',
    school: { name: 'School', phone: '123', created_by: 'internal', secret: 'x' },
    student: {
      id: 's1',
      name: 'Amina',
      class: 'P4',
      guardian_email: 'parent@example.com',
      guardian_phone: '0700',
    },
    reportCard: { snapshot: 'old' },
    remarks: { teacher_comment: 'Good' },
  });

  assert.deepEqual(card.school, {
    name: 'School',
    address: '',
    district: '',
    phone: '123',
    emis_number: '',
    uneb_centre_number: '',
    motto: '',
  });
  assert.equal(card.student.guardian_email, undefined);
  assert.equal(card.student.guardian_phone, undefined);
  assert.equal(card.reportCard, undefined);
  assert.equal(card.remarks.teacher_comment, 'Good');
});

test('portalExpiryDate returns a future date or empty for never', () => {
  assert.equal(portalExpiryDate('never'), '');
  const date = new Date(portalExpiryDate(7));
  assert.ok(date.getTime() > Date.now() + 6 * 24 * 60 * 60 * 1000);
});
