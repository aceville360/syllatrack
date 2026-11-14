import test from 'node:test';
import assert from 'node:assert/strict';

import {
  countSubtopics,
  coverageForTopics,
  parseSubtopics,
  recordBelongsToTopic,
  serializeSubtopics,
  termWeekCount,
  weekOfTerm,
} from '../src/lib/pacing.js';

test('parseSubtopics accepts JSON, legacy CSV and arrays', () => {
  assert.deepEqual(parseSubtopics('["A","B"]'), ['A', 'B']);
  assert.deepEqual(parseSubtopics('A, B ,,C'), ['A', 'B', 'C']);
  assert.deepEqual(parseSubtopics(['A']), ['A']);
  assert.deepEqual(parseSubtopics(''), []);
  assert.deepEqual(parseSubtopics(null), []);
});

test('serializeSubtopics round-trips through parseSubtopics', () => {
  const subtopics = ['Parts of a plant', 'Photosynthesis'];
  assert.deepEqual(parseSubtopics(serializeSubtopics(subtopics)), subtopics);
});

test('countSubtopics sums across topics', () => {
  assert.equal(
    countSubtopics([{ subtopics: ['a', 'b'] }, { subtopics: ['c'] }]),
    3
  );
  assert.equal(countSubtopics([]), 0);
});

test('coverageForTopics measures distinct covered subtopics', () => {
  const topics = [
    { subtopics: ['a', 'b'] },
    { subtopics: ['c', 'd'] },
  ];

  assert.equal(coverageForTopics(topics, [{ subtopic: 'a' }, { subtopic: 'b' }]), 50);
  assert.equal(coverageForTopics(topics, [{ subtopic: 'a' }, { subtopic: 'a' }]), 25);
  assert.equal(
    coverageForTopics(topics, [
      { subtopic: 'a' },
      { subtopic: 'b' },
      { subtopic: 'c' },
      { subtopic: 'd' },
    ]),
    100
  );
  assert.equal(coverageForTopics([], [{ subtopic: 'a' }]), 0);
});

test('recordBelongsToTopic matches both the row id and the syllabus key', () => {
  const importedTopic = { id: 'pb_record_1', curriculum_key: 'p4-sci-t1-1' };

  assert.equal(recordBelongsToTopic({ topic_id: 'pb_record_1' }, importedTopic), true);
  assert.equal(recordBelongsToTopic({ topic_id: 'p4-sci-t1-1' }, importedTopic), true);
  assert.equal(recordBelongsToTopic({ topic_id: 'other' }, importedTopic), false);
  assert.equal(recordBelongsToTopic(null, importedTopic), false);
});

test('termWeekCount derives weeks from dates and clamps the result', () => {
  assert.equal(termWeekCount('2024-01-15', '2024-04-15'), 13);
  assert.equal(termWeekCount(null, '2024-04-08'), 13);
  assert.equal(termWeekCount('2024-04-08', '2024-01-15'), 13);
  // Longer than 20 weeks is clamped rather than producing an unusable picker.
  assert.equal(termWeekCount('2024-01-01', '2024-12-31'), 20);
  assert.equal(termWeekCount('2024-01-15', '2024-01-22'), 1);
});

test('weekOfTerm reports the current week only inside the term', () => {
  assert.equal(weekOfTerm('2024-01-15', '2024-04-08', new Date('2024-01-15T12:00:00Z')), 1);
  assert.equal(weekOfTerm('2024-01-15', '2024-04-08', new Date('2024-01-29T12:00:00Z')), 3);
  assert.equal(weekOfTerm('2024-01-15', '2024-04-08', new Date('2024-01-01T12:00:00Z')), null);
  assert.equal(weekOfTerm('2024-01-15', '2024-04-08', new Date('2024-05-01T12:00:00Z')), null);
  assert.equal(weekOfTerm(null, null, new Date()), null);
});
