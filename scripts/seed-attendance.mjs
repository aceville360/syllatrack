#!/usr/bin/env node
// Seeds ~3 weeks of daily attendance for every class so the attendance page,
// learner profiles, dashboard and alerts have data. Idempotent: existing
// student/date pairs are skipped.
//
// Usage:
//   node scripts/seed-attendance.mjs [--base http://127.0.0.1:8090] [--days 15]

import { lastSchoolDays } from '../apps/web/src/lib/attendanceStats.js';

const args = process.argv.slice(2);
const argValue = (name, fallback) => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : fallback;
};

const BASE = argValue('--base', 'http://127.0.0.1:8090');
const EMAIL = argValue('--email', 'director@sankara.ug');
const PASSWORD = argValue('--password', 'admin123');
const DAYS = Number(argValue('--days', '15'));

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

// FNV-1a plus a final avalanche so adjacent ids/dates do not produce
// correlated statuses.
const hash = (value) => {
  let result = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    result ^= value.charCodeAt(i);
    result = Math.imul(result, 16777619);
  }
  result ^= result >>> 16;
  result = Math.imul(result, 0x7feb352d);
  result ^= result >>> 15;
  result = Math.imul(result, 0x846ca68b);
  result ^= result >>> 16;
  return result >>> 0;
};

async function listAll(collection, filter) {
  const items = [];
  let page = 1;
  for (;;) {
    // eslint-disable-next-line no-await-in-loop
    const batch = await api(
      `/api/collections/${collection}/records?perPage=500&page=${page}&filter=${encodeURIComponent(filter)}`
    );
    items.push(...batch.items);
    if (batch.items.length < 500) break;
    page += 1;
  }
  return items;
}

async function main() {
  const auth = await api('/api/collections/st_users/auth-with-password', {
    method: 'POST',
    body: { identity: EMAIL, password: PASSWORD },
  });
  token = auth.token;
  const schoolId = auth.record.school_id;
  console.log(`Signed in as ${auth.record.email} (school ${schoolId})`);

  const students = await listAll('st_students', `school_id = "${schoolId}" && status = "active"`);
  console.log(`Roster: ${students.length} active students`);

  const existing = await listAll('st_attendance', `school_id = "${schoolId}"`);
  const seen = new Set(
    existing.map((record) => `${record.student_id}::${String(record.date).slice(0, 10)}`)
  );

  const days = lastSchoolDays(DAYS);
  const payloads = [];

  for (const day of days) {
    for (const student of students) {
      const key = `${student.id}::${day}`;
      if (seen.has(key)) continue;

      // ~12% of learners are persistent low attenders; the rest are mostly present.
      const lowAttender = hash(student.name) % 100 < 12;
      const roll = hash(`${student.id}${day}`) % 100;
      const absentCutoff = lowAttender ? 30 : 5;
      const lateCutoff = absentCutoff + (lowAttender ? 8 : 5);
      const excusedCutoff = lateCutoff + 2;

      let status = 'present';
      if (roll < absentCutoff) status = 'absent';
      else if (roll < lateCutoff) status = 'late';
      else if (roll < excusedCutoff) status = 'excused';

      payloads.push({
        school_id: schoolId,
        class: student.class,
        date: `${day} 00:00:00.000Z`,
        student_id: student.id,
        status,
        notes: status === 'excused' ? 'Excused by guardian' : '',
        recorded_by: auth.record.id,
      });
      seen.add(key);
    }
  }

  let created = 0;
  for (let i = 0; i < payloads.length; i += 10) {
    const chunk = payloads.slice(i, i + 10);
    // eslint-disable-next-line no-await-in-loop
    const settled = await Promise.allSettled(
      chunk.map((payload) =>
        api('/api/collections/st_attendance/records', { method: 'POST', body: payload })
      )
    );
    settled.forEach((entry) => {
      if (entry.status === 'fulfilled') created += 1;
      else console.error('Failed:', entry.reason?.message);
    });
  }

  console.log(`Attendance: ${created} new records over ${days.length} school days (${existing.length} existed)`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
