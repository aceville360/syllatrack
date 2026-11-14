import test from 'node:test';
import assert from 'node:assert/strict';

import {
  addDays,
  formatDateKey,
  isSchoolDay,
  lastSchoolDays,
  lowAttendanceStudents,
  parseDateKey,
  summarizeAttendance,
  summarizeByDate,
  summarizeByStudent,
} from '../src/lib/attendanceStats.js';

test('date keys round-trip without timezone drift', () => {
  const date = new Date(2024, 0, 15, 12, 0, 0);
  assert.equal(formatDateKey(date), '2024-01-15');
  assert.equal(formatDateKey(parseDateKey('2024-01-15')), '2024-01-15');
  assert.equal(addDays('2024-01-15', 1), '2024-01-16');
  assert.equal(addDays('2024-01-31', 1), '2024-02-01');
  assert.equal(parseDateKey('nope'), null);
});

test('school days skip weekends', () => {
  assert.equal(isSchoolDay('2024-01-15'), true); // Monday
  assert.equal(isSchoolDay('2024-01-20'), false); // Saturday
  assert.equal(isSchoolDay('2024-01-21'), false); // Sunday
});

test('lastSchoolDays walks back over weekends, newest first', () => {
  assert.deepEqual(lastSchoolDays(5, new Date(2024, 0, 20, 12)), [
    '2024-01-19',
    '2024-01-18',
    '2024-01-17',
    '2024-01-16',
    '2024-01-15',
  ]);
});

test('summarizeAttendance counts statuses and attended rate', () => {
  const summary = summarizeAttendance([
    { status: 'present' },
    { status: 'present' },
    { status: 'late' },
    { status: 'absent' },
    { status: 'excused' },
  ]);

  assert.equal(summary.total, 5);
  assert.equal(summary.present, 2);
  assert.equal(summary.late, 1);
  assert.equal(summary.absent, 1);
  assert.equal(summary.excused, 1);
  assert.equal(summary.attended, 3);
  assert.equal(summary.rate, 60);
  assert.equal(summarizeAttendance([]).rate, null);
});

test('summaries group by student and by date', () => {
  const records = [
    { student_id: 'a', date: '2024-01-15 00:00:00.000Z', status: 'present' },
    { student_id: 'a', date: '2024-01-16 00:00:00.000Z', status: 'absent' },
    { student_id: 'b', date: '2024-01-15 00:00:00.000Z', status: 'late' },
  ];

  const byStudent = summarizeByStudent(records);
  assert.equal(byStudent.get('a').total, 2);
  assert.equal(byStudent.get('a').rate, 50);
  assert.equal(byStudent.get('b').rate, 100);

  const byDate = summarizeByDate(records);
  assert.equal(byDate.get('2024-01-15').attended, 2);
  assert.equal(byDate.get('2024-01-15').rate, 100);
  assert.equal(byDate.get('2024-01-16').rate, 0);
});

test('lowAttendanceStudents needs enough days and a low rate', () => {
  const summaries = new Map([
    ['a', { total: 10, rate: 70, attended: 7 }],
    ['b', { total: 10, rate: 90, attended: 9 }],
    ['c', { total: 3, rate: 33, attended: 1 }],
  ]);

  const flagged = lowAttendanceStudents(summaries, { threshold: 80, minDays: 5 });
  assert.deepEqual(flagged.map((entry) => entry.studentId), ['a']);
});
