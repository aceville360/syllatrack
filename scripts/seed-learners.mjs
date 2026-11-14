#!/usr/bin/env node
// Backfills learner-level data: a roster per class, assessment scores and
// homework submissions. Idempotent: existing students/results/submissions are
// left alone, so it can be run again after adding assessments.
//
// Usage:
//   node scripts/seed-learners.mjs [--base http://127.0.0.1:8090]

import { curriculumData } from '../apps/web/src/lib/curriculumData.js';

const args = process.argv.slice(2);
const argValue = (name, fallback) => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : fallback;
};

const BASE = argValue('--base', 'http://127.0.0.1:8090');
const EMAIL = argValue('--email', 'director@sankara.ug');
const PASSWORD = argValue('--password', 'admin123');

const CLASSES = Object.keys(curriculumData);
const FIRST_NAMES = [
  'Aisha', 'Brian', 'Cynthia', 'David', 'Esther', 'Farouk', 'Grace', 'Henry',
  'Irene', 'James', 'Kevin', 'Lydia', 'Moses', 'Nancy', 'Oscar', 'Patricia',
  'Rashid', 'Sarah', 'Timothy', 'Winnie', 'Alex', 'Betty', 'Collins', 'Doreen',
];
const SURNAMES = [
  'Nakato', 'Okello', 'Namubiru', 'Ssemakula', 'Achieng', 'Mugisha',
  'Kyaligonza', 'Nabirye', 'Tumusiime', 'Byaruhanga', 'Atim', 'Ochieng',
  'Nakiganda', 'Wasswa', 'Auma', 'Kato', 'Nansubuga', 'Kiiza', 'Nabukeera', 'Opio',
];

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
    throw new Error(`${options.method || 'GET'} ${path} -> ${response.status}: ${text.slice(0, 200)}`);
  }
  return data;
}

const hash = (value) => {
  let result = 0;
  for (let i = 0; i < value.length; i += 1) {
    result = (result * 31 + value.charCodeAt(i)) % 100000;
  }
  return result;
};

// A stable "ability" percentage per learner, so re-runs stay consistent.
const abilityFor = (name) => 34 + (hash(name) % 58);

async function main() {
  const auth = await api('/api/collections/st_users/auth-with-password', {
    method: 'POST',
    body: { identity: EMAIL, password: PASSWORD },
  });
  token = auth.token;
  const schoolId = auth.record.school_id;
  console.log(`Signed in as ${auth.record.email} (school ${schoolId})`);

  // ---- Roster ----
  const existingStudents = await api(
    `/api/collections/st_students/records?perPage=500&filter=${encodeURIComponent(
      `school_id = "${schoolId}"`
    )}`
  );
  const studentsByClass = new Map();
  existingStudents.items.forEach((student) => {
    const bucket = studentsByClass.get(student.class) || [];
    bucket.push(student);
    studentsByClass.set(student.class, bucket);
  });

  let studentsCreated = 0;
  for (const [classIndex, classLevel] of CLASSES.entries()) {
    const existing = studentsByClass.get(classLevel) || [];
    if (existing.length >= 12) continue;

    const needed = 12 - existing.length;
    const pending = [];
    for (let i = 0; i < needed; i += 1) {
      const sequence = existing.length + i + 1;
      const first = FIRST_NAMES[(classIndex * 7 + sequence) % FIRST_NAMES.length];
      const surname = SURNAMES[(classIndex * 5 + sequence * 3) % SURNAMES.length];
      const guardianFirst = FIRST_NAMES[(sequence * 11) % FIRST_NAMES.length];
      const grade = Number(classLevel.replace(/\D/g, '')) || 4;
      const birthYear = new Date().getFullYear() - (grade + 5);
      const month = ((sequence * 5) % 12) + 1;
      const day = ((sequence * 7) % 27) + 1;

      pending.push({
        school_id: schoolId,
        class: classLevel,
        name: `${first} ${surname}`,
        admission_no: `${classLevel}-${String(sequence).padStart(2, '0')}`,
        lin: `LIN-${schoolId.slice(-4).toUpperCase()}-${classLevel}-${String(sequence).padStart(3, '0')}`,
        sex: sequence % 2 === 0 ? 'female' : 'male',
        date_of_birth: `${birthYear}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')} 00:00:00.000Z`,
        admission_date: `${new Date().getFullYear() - 1}-01-15 00:00:00.000Z`,
        enrollment_status: 'active',
        guardian_name: `${guardianFirst} ${surname}`,
        guardian_email: `${guardianFirst.toLowerCase()}.${surname.toLowerCase()}@example.com`,
        guardian_phone: `07${String(10 + ((sequence * 7) % 89)).padStart(2, '0')} ${String(
          100 + (sequence * 37) % 900
        )} ${String(100 + (sequence * 53) % 900)}`,
        status: 'active',
        notes: '',
      });
    }

    const settled = await Promise.allSettled(
      pending.map((payload) =>
        api('/api/collections/st_students/records', { method: 'POST', body: payload })
      )
    );
    settled.forEach((entry) => {
      if (entry.status === 'fulfilled') {
        studentsCreated += 1;
        const record = entry.value;
        const bucket = studentsByClass.get(record.class) || [];
        bucket.push(record);
        studentsByClass.set(record.class, bucket);
      }
    });
  }
  console.log(`Roster: ${studentsCreated} new students (${existingStudents.totalItems} existed)`);

  const allStudents = [...studentsByClass.values()].flat();

  // ---- Assessment results ----
  const assessments = await api(
    `/api/collections/st_assessments/records?perPage=500&filter=${encodeURIComponent(
      `school_id = "${schoolId}"`
    )}`
  );
  const existingResults = await api(
    `/api/collections/st_assessment_results/records?perPage=500&filter=${encodeURIComponent(
      `school_id = "${schoolId}"`
    )}`
  );
  const seenResults = new Set(
    existingResults.items.map((result) => `${result.assessment_id}::${result.student_id}`)
  );

  const resultPayloads = [];
  for (const assessment of assessments.items) {
    const maxScore = Number(assessment.max_score) || 20;
    const students = studentsByClass.get(assessment.class) || [];
    for (const student of students) {
      const key = `${assessment.id}::${student.id}`;
      if (seenResults.has(key)) continue;
      const base = abilityFor(student.name);
      const noise = (hash(`${assessment.id}${student.id}`) % 21) - 10;
      const percent = Math.min(100, Math.max(5, base + noise));
      resultPayloads.push({
        school_id: schoolId,
        assessment_id: assessment.id,
        student_id: student.id,
        score: Math.round((percent / 100) * maxScore),
        remarks: percent < 50 ? 'Needs support' : '',
      });
      seenResults.add(key);
    }
  }

  let resultsCreated = 0;
  for (let i = 0; i < resultPayloads.length; i += 10) {
    const chunk = resultPayloads.slice(i, i + 10);
    // eslint-disable-next-line no-await-in-loop
    const settled = await Promise.allSettled(
      chunk.map((payload) =>
        api('/api/collections/st_assessment_results/records', { method: 'POST', body: payload })
      )
    );
    settled.forEach((entry) => {
      if (entry.status === 'fulfilled') resultsCreated += 1;
    });
  }
  console.log(`Assessment results: ${resultsCreated} new scores`);

  // ---- Homework submissions ----
  const homework = await api(
    `/api/collections/st_homework/records?perPage=500&filter=${encodeURIComponent(
      `school_id = "${schoolId}"`
    )}`
  );
  const existingSubmissions = await api(
    `/api/collections/st_homework_submissions/records?perPage=500&filter=${encodeURIComponent(
      `school_id = "${schoolId}"`
    )}`
  );
  const seenSubmissions = new Set(
    existingSubmissions.items.map((entry) => `${entry.homework_id}::${entry.student_id}`)
  );

  const submissionPayloads = [];
  for (const entry of homework.items) {
    const students = studentsByClass.get(entry.class) || [];
    for (const student of students) {
      const key = `${entry.id}::${student.id}`;
      if (seenSubmissions.has(key)) continue;
      const submitted = hash(`${entry.id}${student.id}`) % 100 < 86;
      const marked = Boolean(entry.marked_date) && submitted;
      const base = abilityFor(student.name);
      const score = submitted
        ? Math.min(100, Math.max(10, base + ((hash(`${student.id}${entry.id}`) % 15) - 7)))
        : '';
      submissionPayloads.push({
        school_id: schoolId,
        homework_id: entry.id,
        student_id: student.id,
        submitted,
        marked,
        score: marked ? Math.round(score) : null,
        remarks: '',
      });
      seenSubmissions.add(key);
    }
  }

  let submissionsCreated = 0;
  for (let i = 0; i < submissionPayloads.length; i += 10) {
    const chunk = submissionPayloads.slice(i, i + 10);
    // eslint-disable-next-line no-await-in-loop
    const settled = await Promise.allSettled(
      chunk.map((payload) =>
        api('/api/collections/st_homework_submissions/records', { method: 'POST', body: payload })
      )
    );
    settled.forEach((entry) => {
      if (entry.status === 'fulfilled') submissionsCreated += 1;
    });
  }
  console.log(`Homework submissions: ${submissionsCreated} new records`);

  console.log('Done.', {
    students: allStudents.length,
    assessments: assessments.totalItems,
    homework: homework.totalItems,
  });
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
