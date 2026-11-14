#!/usr/bin/env node
// Aligns the demo school with the new academic-year model and seeds
// question-level exam data so the mastery dashboard has real heatmaps.
//
// Usage: node scripts/seed-academic-mastery.mjs

const BASE = process.env.PB_URL || 'http://127.0.0.1:8090';
const EMAIL = process.env.PB_DIRECTOR_EMAIL || 'director@sankara.ug';
const PASSWORD = process.env.PB_DIRECTOR_PASSWORD || 'admin123';

const round = (value) => Math.round(value * 100) / 100;
const hash = (value) => {
  let result = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    result ^= value.charCodeAt(i);
    result = Math.imul(result, 16777619);
  }
  return result >>> 0;
};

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

  const list = async (path) => (await fetch(`${BASE}${path}`, { headers })).json();
  const patch = async (path, body) => {
    const response = await fetch(`${BASE}${path}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify(body),
    });
    if (!response.ok) throw new Error(`PATCH ${path} failed (${response.status})`);
  };
  const create = async (collection, body) => {
    const response = await fetch(`${BASE}/api/collections/${collection}/records`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });
    if (!response.ok) throw new Error(`POST ${collection} failed (${response.status})`);
    return response.json();
  };

  // 1. Academic year and terms aligned with the demo register (Term 1, Sep–Dec).
  const years = await list(
    `/api/collections/st_academic_years/records?perPage=20&filter=${encodeURIComponent(`school_id = "${schoolId}"`)}`
  );
  const currentYear = years.items.find((year) => year.is_current) || years.items[0];
  if (currentYear) {
    await patch(`/api/collections/st_academic_years/records/${currentYear.id}`, {
      name: '2026/2027',
      start_date: '2026-09-01 00:00:00.000Z',
      end_date: '2027-08-31 00:00:00.000Z',
      is_current: true,
    });
  }

  const calendar = await list(
    `/api/collections/st_academic_calendar/records?perPage=20&filter=${encodeURIComponent(`school_id = "${schoolId}"`)}&sort=term_number`
  );
  const termDates = [
    ['2026-09-01', '2026-12-18'],
    ['2027-01-11', '2027-04-03'],
    ['2027-04-26', '2027-08-06'],
  ];
  for (const [index, term] of calendar.items.entries()) {
    const dates = termDates[index] || termDates[termDates.length - 1];
    await patch(`/api/collections/st_academic_calendar/records/${term.id}`, {
      start_date: `${dates[0]} 00:00:00.000Z`,
      end_date: `${dates[1]} 00:00:00.000Z`,
      academic_year_id: currentYear?.id || '',
    });
  }

  // 2. Form teachers for the four demo classes.
  const users = await list(
    `/api/collections/st_users/records?perPage=50&filter=${encodeURIComponent(`school_id = "${schoolId}"`)}`
  );
  const classes = await list(
    `/api/collections/st_classes/records?perPage=50&filter=${encodeURIComponent(`school_id = "${schoolId}"`)}&sort=name`
  );
  for (const classRow of classes.items) {
    if (classRow.form_teacher_id) continue;
    const teacher =
      users.items.find(
        (user) => user.role === 'teacher' && user.class === classRow.name
      ) || users.items.find((user) => user.role === 'director');
    if (teacher) {
      await patch(`/api/collections/st_classes/records/${classRow.id}`, {
        form_teacher_id: teacher.id,
      });
    }
  }

  // 3. Map four questions per assessment to that term's syllabus topics and
  //    distribute each learner's total score across them with mild variation.
  const assessments = await list(
    `/api/collections/st_assessments/records?perPage=100&filter=${encodeURIComponent(`school_id = "${schoolId}"`)}`
  );
  const topics = await list(
    `/api/collections/st_topics/records?perPage=500&filter=${encodeURIComponent(`school_id = "${schoolId}"`)}`
  );
  const results = await list(
    `/api/collections/st_assessment_results/records?perPage=1000&filter=${encodeURIComponent(`school_id = "${schoolId}"`)}`
  );

  const topicsByKey = new Map();
  topics.items.forEach((topic) => {
    const key = `${topic.class}::${topic.subject}::${topic.term}`;
    const bucket = topicsByKey.get(key) || [];
    bucket.push(topic);
    topicsByKey.set(key, bucket);
  });

  const resultsByAssessment = new Map();
  results.items.forEach((result) => {
    const bucket = resultsByAssessment.get(result.assessment_id) || [];
    bucket.push(result);
    resultsByAssessment.set(result.assessment_id, bucket);
  });

  const existingQuestions = await list(
    `/api/collections/st_exam_questions/records?perPage=500&filter=${encodeURIComponent(`school_id = "${schoolId}"`)}`
  );
  const questionsDone = new Set(existingQuestions.items.map((question) => question.assessment_id));

  let questionCount = 0;
  let scoreCount = 0;

  for (const assessment of assessments.items) {
    if (!assessment.max_score) continue;
    const pool = topicsByKey.get(`${assessment.class}::${assessment.subject}::${assessment.term}`) || [];
    if (pool.length === 0 || questionsDone.has(assessment.id)) continue;

    const count = Math.min(4, pool.length);
    const per = round(Number(assessment.max_score) / count);
    const questions = [];

    for (let index = 0; index < count; index += 1) {
      const topic = pool[index % pool.length];
      const max = index === count - 1 ? round(Number(assessment.max_score) - per * (count - 1)) : per;
      const question = await create('st_exam_questions', {
        school_id: schoolId,
        assessment_id: assessment.id,
        question_no: `Q${index + 1}`,
        topic_id: topic.id,
        topic_name: topic.topic_name,
        curriculum_key: topic.curriculum_key || '',
        subtopic: '',
        max_score: max,
        order_index: index,
      });
      questions.push(question);
      questionCount += 1;
    }

    const assessmentResults = resultsByAssessment.get(assessment.id) || [];
    const jobs = [];
    assessmentResults.forEach((result) => {
      if (result.score === null || result.score === undefined) return;
      const ratio = Number(result.score) / Number(assessment.max_score);
      questions.forEach((question, index) => {
        if (!question.id) return;
        const variation = 0.82 + ((hash(`${result.student_id}-${index}`) % 38) / 100);
        const raw = Number(question.max_score) * ratio * variation;
        const score = Math.min(Number(question.max_score), Math.max(0, Math.round(raw * 2) / 2));
        jobs.push(
          create('st_question_results', {
            school_id: schoolId,
            assessment_id: assessment.id,
            question_id: question.id,
            student_id: result.student_id,
            score,
          }).then(() => {
            scoreCount += 1;
          })
        );
      });
    });

    for (let i = 0; i < jobs.length; i += 20) {
      await Promise.all(jobs.slice(i, i + 20));
    }
  }

  console.log(
    `Academic year aligned; ${questionCount} questions and ${scoreCount} question scores created.`
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
