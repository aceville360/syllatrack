import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildSubjectRows,
  gradeForPercent,
  masteryOverall,
  overallFromSubjectRows,
} from '../src/lib/reportCards.js';

const assessments = [
  { id: 'a1', subject: 'Science', max_score: 20 },
  { id: 'a2', subject: 'Science', max_score: 10 },
  { id: 'a3', subject: 'English', max_score: 20 },
];
const results = [
  { assessment_id: 'a1', score: 10 },
  { assessment_id: 'a2', score: 8 },
  { assessment_id: 'a3', score: 16 },
];

test('gradeForPercent maps boundaries', () => {
  assert.equal(gradeForPercent(80), 'A');
  assert.equal(gradeForPercent(79), 'B');
  assert.equal(gradeForPercent(60), 'C');
  assert.equal(gradeForPercent(49), 'E');
  assert.equal(gradeForPercent(null), '—');
});

test('buildSubjectRows aggregates weighted assessment percentages', () => {
  const rows = buildSubjectRows({
    assessments,
    results,
    subjects: ['Science', 'English', 'Mathematics'],
    teacherBySubject: { Science: 'Sarah' },
  });

  const science = rows.find((row) => row.subject === 'Science');
  assert.equal(science.percent, 60);
  assert.equal(science.grade, 'C');
  assert.equal(science.teacher, 'Sarah');

  const english = rows.find((row) => row.subject === 'English');
  assert.equal(english.percent, 80);
  assert.equal(english.grade, 'A');

  assert.equal(rows.find((row) => row.subject === 'Mathematics').percent, null);
});

test('overallFromSubjectRows averages the subject percentages', () => {
  const rows = [
    { percent: 60 },
    { percent: 80 },
    { percent: null },
  ];
  assert.equal(overallFromSubjectRows(rows), 70);
});

test('masteryOverall resolves a learner overall mastery', () => {
  const mastery = {
    students: [{ student: { id: 's1' }, overall: { percent: 72 } }],
  };
  assert.equal(masteryOverall(mastery, 's1'), 72);
  assert.equal(masteryOverall(mastery, 's2'), null);
});
