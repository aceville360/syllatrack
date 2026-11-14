import test from 'node:test';
import assert from 'node:assert/strict';

import {
  generateHeadComment,
  generateTeacherComment,
} from '../src/lib/commentGenerator.js';

const topics = [
  { name: 'Plant Life', percent: 90 },
  { name: 'Weather Changes', percent: 45 },
  { name: 'Our District', percent: 55 },
];

test('generated comment names strengths and gaps', () => {
  const comment = generateTeacherComment({
    studentName: 'Brian Ssemakula',
    overall: 78,
    attendanceRate: 72,
    homeworkRate: 60,
    topics,
    threshold: 60,
  });

  assert.match(comment, /Brian has made steady progress with an overall average of 78%/);
  assert.match(comment, /Plant Life/);
  assert.match(comment, /Weather Changes/);
  assert.match(comment, /Attendance was 72%/);
  assert.match(comment, /Homework completion was 60%/);
});

test('excellent comment omits gap language when no gap', () => {
  const comment = generateTeacherComment({
    studentName: 'Amina',
    overall: 91,
    attendanceRate: 96,
    homeworkRate: 95,
    topics: [{ name: 'Fractions', percent: 92 }],
  });
  assert.match(comment, /excellent/);
  assert.doesNotMatch(comment, /revise/);
});

test('head comment scales with overall', () => {
  assert.match(generateHeadComment({ overall: 90, attendanceRate: 95 }), /Excellent/);
  assert.match(generateHeadComment({ overall: 65, attendanceRate: 80 }), /Good progress/);
  assert.match(generateHeadComment({ overall: 40, attendanceRate: 50 }), /More effort/);
});
