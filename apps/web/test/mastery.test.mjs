import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildInterventionGroups,
  buildTopicMastery,
  masteryBand,
  questionTopicKey,
  studentMasteryTopics,
} from '../src/lib/mastery.js';

const questions = [
  { id: 'q1', topic_id: 't1', topic_name: 'Plants', max_score: 10 },
  { id: 'q2', topic_id: 't1', topic_name: 'Plants', max_score: 10 },
  { id: 'q3', topic_id: 't2', topic_name: 'Nutrition', max_score: 20 },
];
const students = [
  { id: 's1', name: 'Amina' },
  { id: 's2', name: 'Brian' },
];
const results = [
  { question_id: 'q1', student_id: 's1', score: 8 },
  { question_id: 'q2', student_id: 's1', score: 6 },
  { question_id: 'q3', student_id: 's1', score: 10 },
  { question_id: 'q1', student_id: 's2', score: 4 },
  { question_id: 'q2', student_id: 's2', score: 4 },
  { question_id: 'q3', student_id: 's2', score: 8 },
];

test('buildTopicMastery aggregates per topic and overall', () => {
  const mastery = buildTopicMastery({ questions, results, students });
  assert.deepEqual(mastery.topics.map((topic) => topic.name), ['Nutrition', 'Plants']);

  const amina = mastery.students.find((row) => row.student.id === 's1');
  assert.equal(amina.topics.t1.percent, 70);
  assert.equal(amina.topics.t2.percent, 50);
  assert.equal(amina.overall.percent, 60);

  const brian = mastery.students.find((row) => row.student.id === 's2');
  assert.equal(brian.topics.t1.percent, 40);
  assert.equal(brian.topics.t2.percent, 40);
});

test('missing answers stay unknown rather than zero', () => {
  const mastery = buildTopicMastery({
    questions,
    results: [{ question_id: 'q1', student_id: 's1', score: 10 }],
    students: [students[0]],
  });
  const row = mastery.students[0];
  assert.equal(row.topics.t1.percent, 100);
  assert.equal(row.topics.t2.percent, null);
});

test('intervention groups flag learners below the threshold', () => {
  const mastery = buildTopicMastery({ questions, results, students });
  const groups = buildInterventionGroups({
    mastery,
    threshold: 60,
    className: 'P4',
    subject: 'Science',
  });
  assert.equal(groups.length, 2);
  assert.equal(groups.find((group) => group.topicName === 'Plants').count, 1);
  assert.equal(groups.find((group) => group.topicName === 'Nutrition').count, 2);
});

test('masteryBand uses secure/developing/critical', () => {
  assert.equal(masteryBand(85), 'secure');
  assert.equal(masteryBand(60), 'developing');
  assert.equal(masteryBand(59), 'critical');
  assert.equal(masteryBand(null), 'unknown');
});

test('studentMasteryTopics returns topic bands for a profile', () => {
  const mastery = buildTopicMastery({ questions, results, students });
  const rows = studentMasteryTopics(mastery, 's1', 60);
  assert.equal(rows.length, 2);
  assert.equal(rows.find((row) => row.name === 'Nutrition').band, 'critical');
});

test('questionTopicKey prefers topic id then curriculum key', () => {
  assert.equal(questionTopicKey({ topic_id: 't1', topic_name: 'Plants' }), 't1');
  assert.equal(questionTopicKey({ curriculum_key: 'k1' }), 'k1');
});
