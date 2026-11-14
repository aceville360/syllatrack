#!/usr/bin/env node
// Fills the local PocketBase with a believable term of activity so the
// dashboards, alerts and coverage charts have something to show while
// developing. Safe to run once: it refuses to add a second batch unless
// --force is passed.
//
// Usage:
//   node scripts/seed-demo.mjs [--base http://127.0.0.1:8090] [--force]

import { curriculumData } from '../apps/web/src/lib/curriculumData.js';

const args = process.argv.slice(2);
const argValue = (name, fallback) => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : fallback;
};

const BASE = argValue('--base', 'http://127.0.0.1:8090');
const EMAIL = argValue('--email', 'director@sankara.ug');
const PASSWORD = argValue('--password', 'admin123');
const TERM = argValue('--term', 'Term 1');
const FORCE = args.includes('--force');

const CLASSES = Object.keys(curriculumData);
const SUBJECTS = Object.keys(curriculumData[CLASSES[0]]);

let token = '';

async function api(path, options = {}) {
  const response = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: token } : {}),
      ...(options.headers || {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new Error(`${options.method || 'GET'} ${path} -> ${response.status}: ${text.slice(0, 300)}`);
  }
  return data;
}

const isoDate = (date) => date.toISOString().replace('T', ' ');

async function main() {
  const auth = await api('/api/collections/st_users/auth-with-password', {
    method: 'POST',
    body: { identity: EMAIL, password: PASSWORD },
  });
  token = auth.token;
  const schoolId = auth.record.school_id;
  console.log(`Signed in as ${auth.record.email} (school ${schoolId})`);

  const existing = await api(
    `/api/collections/st_lesson_logs/records?perPage=1&filter=${encodeURIComponent(
      `school_id = "${schoolId}" && term = "${TERM}"`
    )}`
  );

  if (existing.totalItems > 0 && !FORCE) {
    console.log(`Found ${existing.totalItems} lesson logs for ${TERM}; nothing to do (use --force to add more).`);
    return;
  }

  // Align demo dates with the seeded Term 1 calendar (a 2024 term) so "week"
  // ordering looks natural in the UI.
  const calendar = await api(
    `/api/collections/st_academic_calendar/records?perPage=20&filter=${encodeURIComponent(
      `school_id = "${schoolId}"`
    )}`
  );
  const termRecord = calendar.items.find((entry) => entry.term_name === TERM);
  const termStart = termRecord?.start_date ? new Date(termRecord.start_date.replace(' ', 'T')) : new Date('2024-01-15T00:00:00Z');

  // Assign each class/subject to its teacher so role-scoped views are useful.
  const users = await api(
    `/api/collections/st_users/records?perPage=200&filter=${encodeURIComponent(`school_id = "${schoolId}"`)}`
  );
  const teacherFor = (classLevel, subject) =>
    users.items.find(
      (entry) => entry.role === 'teacher' && entry.class === classLevel && entry.subject === subject
    )?.id || auth.record.id;

  const counts = { lessons: 0, assessments: 0, homework: 0 };
  let offsetDays = 0;

  for (const classLevel of CLASSES) {
    for (const subject of SUBJECTS) {
      const topics = curriculumData[classLevel]?.[subject]?.[TERM] || [];
      if (topics.length === 0) continue;

      for (const [topicIndex, topic] of topics.entries()) {
        const subtopics = topic.subtopics.slice(0, Math.min(4, topic.subtopics.length));

        for (const [subIndex, subtopic] of subtopics.entries()) {
          // Skip roughly a third of the syllabus so coverage stays below 100%.
          if ((topicIndex + subIndex) % 3 === 2) continue;

          const date = new Date(termStart);
          date.setDate(date.getDate() + offsetDays);
          offsetDays += 2;

          await api('/api/collections/st_lesson_logs/records', {
            method: 'POST',
            body: {
              teacher_id: teacherFor(classLevel, subject),
              class: classLevel,
              subject,
              term: TERM,
              topic_id: topic.id,
              subtopic,
              date: isoDate(date),
              duration_mins: 40,
              notes: `Covered ${subtopic.toLowerCase()} with worked examples.`,
              school_id: schoolId,
            },
          });
          counts.lessons += 1;
        }

        // An assessment for every other topic, with a realistic spread of scores.
        if (topicIndex % 2 === 0) {
          const maxScore = 20;
          const avgScore = 7 + ((topicIndex * 3 + subject.length) % 11);
          const total = 45;
          const pass = Math.round((avgScore / maxScore) * total);

          await api('/api/collections/st_assessments/records', {
            method: 'POST',
            body: {
              teacher_id: teacherFor(classLevel, subject),
              class: classLevel,
              subject,
              term: TERM,
              topic_id: topic.id,
              topic_name: topic.name,
              date: isoDate(new Date(termStart.getTime() + (topicIndex + 1) * 7 * 86400000)),
              max_score: maxScore,
              avg_score: avgScore,
              pass_count: pass,
              fail_count: total - pass,
              total_learners: total,
              notes: avgScore / maxScore < 0.5 ? 'Reteach before moving on.' : '',
              school_id: schoolId,
            },
          });
          counts.assessments += 1;
        }

        // Homework for the first two topics of each class/subject.
        if (topicIndex < 2) {
          const given = new Date(termStart.getTime() + (topicIndex + 1) * 6 * 86400000);
          const due = new Date(given.getTime() + 3 * 86400000);
          const marked = topicIndex === 0;

          await api('/api/collections/st_homework/records', {
            method: 'POST',
            body: {
              teacher_id: teacherFor(classLevel, subject),
              assigned_by: auth.record.id,
              class: classLevel,
              subject,
              term: TERM,
              topic_id: topic.id,
              title: `${topic.name} practice`,
              given_date: isoDate(given),
              due_date: isoDate(due),
              total_learners: 45,
              ...(marked
                ? {
                    submitted_count: 41,
                    marked_count: 41,
                    avg_score: 70,
                    marked_date: isoDate(new Date(due.getTime() + 86400000)),
                  }
                : {}),
              notes: '',
              school_id: schoolId,
              ai_generated: false,
              content: '',
              answer_key: '',
            },
          });
          counts.homework += 1;
        }
      }
    }
  }

  console.log('Seeded:', counts);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
