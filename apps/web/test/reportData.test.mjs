import test from 'node:test';
import assert from 'node:assert/strict';

import {
  assessmentAveragesBySubject,
  enrollmentByClass,
  toCsv,
  totalsForEnrollment,
  workloadByTeacher,
} from '../src/lib/reportData.js';

test('enrollmentByClass counts sex per class and sorts naturally', () => {
  const rows = enrollmentByClass([
    { class: 'P5', sex: 'male' },
    { class: 'P4', sex: 'female' },
    { class: 'P4', sex: 'male' },
    { class: 'P4', sex: '' },
    { class: 'P10', sex: 'female' },
  ]);

  assert.deepEqual(rows.map((row) => row.class), ['P4', 'P5', 'P10']);
  assert.deepEqual(rows[0], { class: 'P4', male: 1, female: 1, unknown: 1, total: 3 });
});

test('totalsForEnrollment sums the class rows', () => {
  const rows = [
    { male: 2, female: 3, unknown: 0, total: 5 },
    { male: 1, female: 0, unknown: 1, total: 2 },
  ];
  assert.deepEqual(totalsForEnrollment(rows), { male: 3, female: 3, unknown: 1, total: 7 });
});

test('workloadByTeacher aggregates periods, subjects and classes', () => {
  const users = [
    { id: 't1', name: 'Sarah' },
    { id: 't2', name: 'James' },
  ];
  const timetable = [
    { teacher_id: 't1', subject: 'Science', class: 'P4', periods_per_slot: 2 },
    { teacher_id: 't1', subject: 'Mathematics', class: 'P5', periods_per_slot: 1 },
    { teacher_id: 't2', subject: 'English', class: 'P4', periods_per_slot: 1 },
    { teacher_id: '', subject: 'English', class: 'P4', periods_per_slot: 1 },
  ];

  const rows = workloadByTeacher(timetable, users);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].name, 'Sarah');
  assert.equal(rows[0].periods, 3);
  assert.deepEqual(rows[0].subjects, ['Mathematics', 'Science']);
  assert.deepEqual(rows[0].classes, ['P4', 'P5']);
});

test('assessmentAveragesBySubject normalises scores', () => {
  const rows = assessmentAveragesBySubject([
    { subject: 'Science', max_score: 20, avg_score: 10, pass_count: 20, total_learners: 40 },
    { subject: 'Science', max_score: 10, avg_score: 8, pass_count: 30, total_learners: 40 },
    { subject: 'English', max_score: 20, avg_score: 16, pass_count: 32, total_learners: 40 },
  ]);

  assert.equal(rows.length, 2);
  assert.equal(rows[0].subject, 'English');
  assert.equal(rows[0].average, 80);
  assert.equal(rows.find((row) => row.subject === 'Science').average, 65);
});

test('toCsv quotes and escapes values', () => {
  const csv = toCsv(['Name', 'Note'], [['A, B', 'He said "hi"']]);
  assert.equal(csv, '"Name","Note"\n"A, B","He said ""hi"""');
});

test('toCsv neutralises spreadsheet formula injection', () => {
  const csv = toCsv(['Name'], [['=1+1'], ['+SUM(A1)'], ['@cmd']]);
  assert.equal(csv, `"Name"\n"'=1+1"\n"'+SUM(A1)"\n"'@cmd"`);
});
