import test from 'node:test';
import assert from 'node:assert/strict';

import {
  normalizeDate,
  normalizeEnrollmentStatus,
  normalizeSex,
  validateStudentRows,
} from '../src/lib/studentImport.js';

test('normalizeSex accepts common variants', () => {
  assert.equal(normalizeSex('Female'), 'female');
  assert.equal(normalizeSex('m'), 'male');
  assert.equal(normalizeSex('boy'), 'male');
  assert.equal(normalizeSex('x'), '');
});

test('normalizeDate handles ISO and day-first dates', () => {
  assert.equal(normalizeDate('2016-05-12'), '2016-05-12');
  assert.equal(normalizeDate('12/05/2016'), '2016-05-12');
  assert.equal(normalizeDate('31/02/2016'), null);
});

test('normalizeEnrollmentStatus defaults to active and maps variants', () => {
  assert.equal(normalizeEnrollmentStatus(''), 'active');
  assert.equal(normalizeEnrollmentStatus('Dropped out'), 'dropped');
  assert.equal(normalizeEnrollmentStatus('nonsense'), '');
});

test('validateStudentRows flags missing names, bad dates and duplicate admissions', () => {
  const result = validateStudentRows([
    { name: 'Amina', admission_no: 'P4-1', sex: 'F', date_of_birth: '2016-01-02' },
    { name: '', admission_no: 'P4-2' },
    { name: 'Brian', admission_no: 'P4-1', sex: 'boy', date_of_birth: '31/02/2016' },
  ]);

  assert.equal(result.valid.length, 1);
  assert.equal(result.invalid.length, 2);
  assert.ok(result.invalid[1].errors.includes('Duplicate admission number in this file'));
  assert.ok(result.invalid[1].errors.includes('Date of birth is invalid'));
});
