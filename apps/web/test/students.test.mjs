import test from 'node:test';
import assert from 'node:assert/strict';

import {
  AT_RISK_AVERAGE,
  AT_RISK_COMPLETION,
  PASS_PERCENT,
  scorePercent,
  summarizeAssessmentResults,
  summarizeClass,
  summarizeStudent,
  summarizeSubmissions,
} from '../src/lib/studentStats.js';
import { parseCsv } from '../src/lib/csv.js';
import { buildMatrix, parseSlot, sortSlots, subjectLoad } from '../src/lib/timetable.js';

test('scorePercent guards invalid input', () => {
  assert.equal(scorePercent(15, 20), 75);
  assert.equal(scorePercent(0, 20), 0);
  assert.equal(scorePercent(5, 0), null);
  assert.equal(scorePercent('', 20), null);
});

test('summarizeAssessmentResults computes average and pass rate', () => {
  const summary = summarizeAssessmentResults(
    [{ score: 8 }, { score: 14 }, { score: 18 }, { score: '' }],
    20
  );
  assert.equal(summary.count, 3);
  assert.equal(summary.average, 67);
  assert.equal(summary.passCount, 2);
  assert.equal(summary.failCount, 1);
  assert.equal(summary.passRate, 67);
  assert.equal(PASS_PERCENT, 50);
});

test('summarizeSubmissions counts submitted, marked and average score', () => {
  const summary = summarizeSubmissions([
    { submitted: true, marked: true, score: 70 },
    { submitted: true, marked: false, score: 50 },
    { submitted: false, marked: false, score: '' },
  ]);
  assert.equal(summary.total, 3);
  assert.equal(summary.submitted, 2);
  assert.equal(summary.marked, 1);
  assert.equal(summary.completion, 67);
  assert.equal(summary.averageScore, 60);
});

test('summarizeStudent combines marks and homework completion', () => {
  const assessmentsById = new Map([['a1', { id: 'a1', max_score: 20 }]]);
  const homeworkById = new Map([['h1', { id: 'h1' }], ['h2', { id: 'h2' }]]);

  const summary = summarizeStudent({
    results: [{ assessment_id: 'a1', score: 8 }],
    assessmentsById,
    submissions: [
      { homework_id: 'h1', submitted: true },
      { homework_id: 'h2', submitted: false },
    ],
    homeworkById,
  });

  assert.equal(summary.assessmentsCount, 1);
  assert.equal(summary.averagePercent, 40);
  assert.equal(summary.completionPercent, 50);
  assert.equal(summary.atRisk, true);
  assert.equal(AT_RISK_AVERAGE, 50);
  assert.equal(AT_RISK_COMPLETION, 60);
});

test('summarizeStudent ignores homework that is not in the term', () => {
  const summary = summarizeStudent({
    results: [],
    assessmentsById: new Map(),
    submissions: [{ homework_id: 'old', submitted: false }],
    homeworkById: new Map(),
  });
  assert.equal(summary.homeworkCount, 0);
  assert.equal(summary.completionPercent, null);
  assert.equal(summary.atRisk, false);
});

test('summarizeClass aggregates averages and risk counts', () => {
  const students = [{ id: 's1' }, { id: 's2' }];
  const summaries = new Map([
    ['s1', { averagePercent: 60, completionPercent: 80, atRisk: false }],
    ['s2', { averagePercent: 40, completionPercent: 50, atRisk: true }],
  ]);
  const summary = summarizeClass(students, summaries);
  assert.equal(summary.students, 2);
  assert.equal(summary.averagePercent, 50);
  assert.equal(summary.completionPercent, 65);
  assert.equal(summary.atRisk, 1);
});

test('parseCsv handles headers, tabs, quotes and blank lines', () => {
  const rows = parseCsv(
    'Name,Admission No,Guardian,Phone\n"Sarah, A.",P4-01,Alice,0700\n\nJohn,P4-02,Bob,0777\n'
  );
  assert.equal(rows.length, 2);
  assert.equal(rows[0].name, 'Sarah, A.');
  assert.equal(rows[0].admission_no, 'P4-01');
  assert.equal(rows[0].guardian_name, 'Alice');

  const tabbed = parseCsv('Jane\tP4-03\tCarol\t0788');
  assert.equal(tabbed[0].name, 'Jane');
  assert.equal(tabbed[0].guardian_phone, '0788');
});

test('timetable helpers parse slots and build the weekly matrix', () => {
  assert.deepEqual(parseSlot('08:00-09:00'), { start: '08:00', end: '09:00' });
  assert.equal(parseSlot('morning'), null);
  assert.deepEqual(sortSlots(['10:00-11:00', '08:00-09:00']), ['08:00-09:00', '10:00-11:00']);

  const records = [
    { day_of_week: 'Monday', time_slot: '09:00-10:00', subject: 'Science', periods_per_slot: 2 },
    { day_of_week: 'Monday', time_slot: '08:00-09:00', subject: 'English', periods_per_slot: 1 },
  ];
  const matrix = buildMatrix(records);
  assert.deepEqual(matrix.slots, ['08:00-09:00', '09:00-10:00']);
  assert.equal(matrix.cells.get('Monday\u000008:00-09:00').subject, 'English');

  const load = subjectLoad(records);
  assert.equal(load.get('Science'), 2);
  assert.equal(load.get('English'), 1);
});
