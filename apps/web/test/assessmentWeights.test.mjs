import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildWeightedBreakdown,
  DEFAULT_ASSESSMENT_WEIGHTS,
  homeworkCategory,
  normalizeAssessmentWeights,
  weightsTotal,
} from '../src/lib/assessmentWeights.js';

const assessments = [
  { id: 'a1', category: 'beginning_of_term', max_score: 20 },
  { id: 'a2', category: 'mid_term', max_score: 20 },
  { id: 'a3', category: 'end_of_term', max_score: 40 },
  { id: 'a4', category: 'class_assignment', max_score: 10 },
];
const results = [
  { assessment_id: 'a1', score: 10 },
  { assessment_id: 'a2', score: 15 },
  { assessment_id: 'a3', score: 30 },
  { assessment_id: 'a4', score: 8 },
];
const homework = [{ id: 'h1' }, { id: 'h2' }];
const submissions = [
  { homework_id: 'h1', score: 80 },
  { homework_id: 'h2', score: 60 },
];

test('normalizeAssessmentWeights clamps and fills defaults', () => {
  const weights = normalizeAssessmentWeights({ homework: 150, mid_term: -4 });
  assert.equal(weights.homework, 100);
  assert.equal(weights.mid_term, 0);
  assert.equal(weights.end_of_term, DEFAULT_ASSESSMENT_WEIGHTS.end_of_term);
  assert.equal(weightsTotal(weights), 100 + 20 + 0 + 20 + 30);
});

test('homeworkCategory averages marked weekly scores', () => {
  const row = homeworkCategory(homework, submissions);
  assert.equal(row.percent, 70);
  assert.equal(row.count, 2);
});

test('buildWeightedBreakdown combines categories with configured weights', () => {
  const breakdown = buildWeightedBreakdown({
    assessments,
    results,
    homework,
    submissions,
    weights: {
      homework: 10,
      class_assignment: 20,
      beginning_of_term: 20,
      mid_term: 20,
      end_of_term: 30,
    },
  });

  assert.equal(breakdown.categories.find((row) => row.key === 'beginning_of_term').percent, 50);
  assert.equal(breakdown.categories.find((row) => row.key === 'mid_term').percent, 75);
  assert.equal(breakdown.categories.find((row) => row.key === 'end_of_term').percent, 75);
  assert.equal(breakdown.categories.find((row) => row.key === 'class_assignment').percent, 80);
  assert.equal(breakdown.total, 71);
  assert.equal(breakdown.availableWeight, 100);
  // Final report grade uses only BOT/mid/EOT, normalised to their own weights.
  assert.equal(breakdown.final.total, 68);
  assert.equal(breakdown.final.availableWeight, 70);
  const normalizedTotal = breakdown.final.categories.reduce(
    (sum, category) => sum + (category.normalizedWeight || 0),
    0
  );
  assert.ok(Math.abs(normalizedTotal - 100) < 0.2);
});

test('final grade excludes homework and class-assignment progress', () => {
  const breakdown = buildWeightedBreakdown({
    assessments,
    results,
    homework,
    submissions,
    weights: { homework: 50, class_assignment: 30, beginning_of_term: 5, mid_term: 5, end_of_term: 10 },
  });
  const examOnly = Math.round(
    (50 * 5 + 75 * 5 + 75 * 10) / 20
  );
  assert.equal(breakdown.final.total, examOnly);
  assert.notEqual(breakdown.final.total, breakdown.total);
});

test('missing categories are excluded and the remaining weights normalised', () => {
  const breakdown = buildWeightedBreakdown({
    assessments: [assessments[0]],
    results: [results[0]],
    homework: [],
    submissions: [],
    weights: {
      homework: 10,
      class_assignment: 20,
      beginning_of_term: 20,
      mid_term: 20,
      end_of_term: 30,
    },
  });
  assert.equal(breakdown.total, 50);
  assert.equal(breakdown.availableWeight, 20);
});
