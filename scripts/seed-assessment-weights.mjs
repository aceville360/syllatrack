#!/usr/bin/env node
// Demo data for the weighted term model: assigns exam periods to existing
// assessments, adds a class assignment and a mid-term exam per class/subject,
// and sets the default category weights.
//
// Usage: node scripts/seed-assessment-weights.mjs

const BASE = process.env.PB_URL || 'http://127.0.0.1:8090';
const EMAIL = process.env.PB_DIRECTOR_EMAIL || 'director@sankara.ug';
const PASSWORD = process.env.PB_DIRECTOR_PASSWORD || 'admin123';

const DEFAULT_WEIGHTS = {
  homework: 10,
  class_assignment: 20,
  beginning_of_term: 20,
  mid_term: 20,
  end_of_term: 30,
};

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

  const request = async (path, options = {}) => {
    const response = await fetch(`${BASE}${path}`, { headers, ...options });
    if (!response.ok) {
      const text = await response.text();
      throw new Error(`${options.method || 'GET'} ${path} failed (${response.status}): ${text}`);
    }
    return response.status === 204 ? null : response.json();
  };
  const list = (path) => request(path);
  const patch = (collection, id, body) =>
    request(`/api/collections/${collection}/records/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  const create = (collection, body) =>
    request(`/api/collections/${collection}/records`, {
      method: 'POST',
      body: JSON.stringify(body),
    });

  const settings = await list(
    `/api/collections/st_school_settings/records?perPage=20&filter=${encodeURIComponent(`school_id = "${schoolId}"`)}`
  );
  if (settings.items[0]) {
    await patch('st_school_settings', settings.items[0].id, {
      assessment_weights: DEFAULT_WEIGHTS,
    });
  }

  const [assessments, students, topics] = await Promise.all([
    list(
      `/api/collections/st_assessments/records?perPage=200&filter=${encodeURIComponent(`school_id = "${schoolId}" && term = "Term 1"`)}&sort=date`
    ),
    list(
      `/api/collections/st_students/records?perPage=200&filter=${encodeURIComponent(`school_id = "${schoolId}"`)}`
    ),
    list(
      `/api/collections/st_topics/records?perPage=500&filter=${encodeURIComponent(`school_id = "${schoolId}" && term = "Term 1"`)}`
    ),
  ]);

  const topicsByClassSubject = new Map();
  topics.items.forEach((topic) => {
    const key = `${topic.class}::${topic.subject}`;
    const bucket = topicsByClassSubject.get(key) || [];
    bucket.push(topic);
    topicsByClassSubject.set(key, bucket);
  });

  const groups = new Map();
  assessments.items.forEach((assessment) => {
    const key = `${assessment.class}::${assessment.subject}`;
    const bucket = groups.get(key) || [];
    bucket.push(assessment);
    groups.set(key, bucket);
  });

  let updatedCategories = 0;
  let createdAssessments = 0;
  let createdResults = 0;

  for (const [key, groupAssessments] of groups.entries()) {
    const [classLevel, subject] = key.split('::');
    const ordered = [...groupAssessments].sort((a, b) =>
      String(a.date).localeCompare(String(b.date))
    );
    const classStudents = students.items.filter((student) => student.class === classLevel);
    const topicPool = topicsByClassSubject.get(key) || [];

    // Existing two assessments become the beginning and end of term papers.
    for (const [index, assessment] of ordered.entries()) {
      const category =
        ordered.length === 1 || index === 0 ? 'beginning_of_term' : 'end_of_term';
      const date = category === 'beginning_of_term' ? '2026-09-24' : '2026-11-20';
      if (!assessment.category || assessment.category === 'other') {
        await patch('st_assessments', assessment.id, {
          category,
          date: `${date} 00:00:00.000Z`,
        });
        updatedCategories += 1;
      }
    }

    const existingCategories = new Set(
      groupAssessments.map((assessment) => assessment.category)
    );

    const topic = ordered[0];
    const topicFallback = topicPool[0];

    for (const definition of [
      {
        category: 'class_assignment',
        topicName: 'Class Assignment',
        date: '2026-10-08',
        maxScore: 20,
      },
      {
        category: 'mid_term',
        topicName: 'Mid-Term Exam',
        date: '2026-10-29',
        maxScore: 50,
      },
    ]) {
      if (existingCategories.has(definition.category)) continue;

      const ratios = classStudents.map(
        (student) => 0.55 + (hash(`${student.id}-${definition.category}`) % 41) / 100
      );
      const average = ratios.length
        ? Math.round(
            (ratios.reduce((sum, ratio) => sum + ratio, 0) / ratios.length) *
              definition.maxScore *
              10
          ) / 10
        : 0;
      const passed = ratios.filter((ratio) => ratio >= 0.5).length;

      const record = await create('st_assessments', {
        teacher_id: topic.teacher_id || auth.record.id,
        class: classLevel,
        subject,
        term: 'Term 1',
        topic_id: topic.topic_id || topicFallback?.id || '',
        topic_name: definition.topicName,
        category: definition.category,
        date: `${definition.date} 00:00:00.000Z`,
        max_score: definition.maxScore,
        avg_score: average,
        pass_count: passed,
        fail_count: ratios.length - passed,
        total_learners: ratios.length,
        notes: 'Demo weighted-assessment data',
        school_id: schoolId,
      });
      createdAssessments += 1;

      const jobs = classStudents.map((student, index) => {
        const score = Math.round(ratios[index] * definition.maxScore * 2) / 2;
        return create('st_assessment_results', {
          school_id: schoolId,
          assessment_id: record.id,
          student_id: student.id,
          score,
          remarks: '',
        }).then(() => {
          createdResults += 1;
        });
      });

      for (let i = 0; i < jobs.length; i += 10) {
        await Promise.all(jobs.slice(i, i + 10));
      }
    }
  }

  console.log(
    `Weights set; ${updatedCategories} categories assigned; ${createdAssessments} assessments and ${createdResults} results created.`
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
