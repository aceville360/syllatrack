#!/usr/bin/env node
// Fills the EMIS-inspired learner fields (sex, date of birth, LIN, admission
// date) for existing demo learners. Idempotent: only blank fields are set.
//
// Usage: node scripts/backfill-learner-profiles.mjs

const BASE = process.env.PB_URL || 'http://127.0.0.1:8090';
const EMAIL = process.env.PB_DIRECTOR_EMAIL || 'director@sankara.ug';
const PASSWORD = process.env.PB_DIRECTOR_PASSWORD || 'admin123';

const hash = (value) => {
  let result = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    result ^= value.charCodeAt(i);
    result = Math.imul(result, 16777619);
  }
  return result >>> 0;
};

const pad = (value) => String(value).padStart(2, '0');

async function main() {
  const auth = await (
    await fetch(`${BASE}/api/collections/st_users/auth-with-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identity: EMAIL, password: PASSWORD }),
    })
  ).json();

  if (!auth.token) throw new Error('Could not sign in as the demo director.');
  const schoolId = auth.record.school_id;
  const headers = { Authorization: auth.token, 'Content-Type': 'application/json' };

  const students = await (
    await fetch(
      `${BASE}/api/collections/st_students/records?perPage=500&filter=${encodeURIComponent(`school_id = "${schoolId}"`)}`,
      { headers }
    )
  ).json();

  let updated = 0;
  for (const [index, student] of students.items.entries()) {
    const patch = {};
    const seed = hash(student.id || student.name);

    if (!student.sex) patch.sex = seed % 2 === 0 ? 'female' : 'male';
    if (!student.date_of_birth) {
      const grade = Number(String(student.class).replace(/\D/g, '')) || 4;
      const birthYear = new Date().getFullYear() - (grade + 5);
      const month = (seed % 12) + 1;
      const day = ((seed >> 4) % 27) + 1;
      patch.date_of_birth = `${birthYear}-${pad(month)}-${pad(day)} 00:00:00.000Z`;
    }
    if (!student.lin) {
      patch.lin = `LIN-${schoolId.slice(-4).toUpperCase()}-${String(index + 1).padStart(4, '0')}`;
    }
    if (!student.admission_date) {
      const year = new Date().getFullYear() - 1;
      patch.admission_date = `${year}-01-15 00:00:00.000Z`;
    }

    if (Object.keys(patch).length === 0) continue;

    // eslint-disable-next-line no-await-in-loop
    const response = await fetch(`${BASE}/api/collections/st_students/records/${student.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify(patch),
    });
    if (response.ok) updated += 1;
    else console.error('Failed to update', student.name, response.status);
  }

  console.log(`Learner profiles: ${updated} updated of ${students.items.length}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
