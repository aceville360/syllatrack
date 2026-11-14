// Topic mastery from question-level exam scores.

const toPercent = (score, max) =>
  max > 0 ? Math.round((Math.max(0, Number(score) || 0) / max) * 100) : null;

export function masteryBand(percent, threshold = 60) {
  if (percent === null || percent === undefined) return 'unknown';
  if (percent >= 80) return 'secure';
  if (percent >= threshold) return 'developing';
  return 'critical';
}

export function questionTopicKey(question) {
  return question?.topic_id || question?.curriculum_key || question?.topic_name || 'unmapped';
}

export function questionTopicName(question) {
  return question?.topic_name || 'Unmapped topic';
}

// Builds student × topic mastery for a set of mapped questions and their
// per-question results. Missing answers produce null (not zero) so a learner is
// not punished for a score that was never entered.
export function buildTopicMastery({ questions = [], results = [], students = [] }) {
  const questionById = new Map(questions.map((question) => [question.id, question]));
  const topics = new Map();
  const studentRows = new Map(
    students.map((student) => [
      student.id,
      {
        student,
        topics: {},
        overall: { score: 0, max: 0, percent: null },
        answered: 0,
      },
    ])
  );

  questions.forEach((question) => {
    const key = questionTopicKey(question);
    if (!topics.has(key)) {
      topics.set(key, {
        key,
        name: questionTopicName(question),
        curriculumKey: question.curriculum_key || '',
        maxScore: 0,
        questionCount: 0,
      });
    }
    const topic = topics.get(key);
    topic.maxScore += Number(question.max_score) || 0;
    topic.questionCount += 1;
  });

  results.forEach((result) => {
    const question = questionById.get(result.question_id);
    const row = studentRows.get(result.student_id);
    if (!question || !row) return;
    if (result.score === '' || result.score === null || result.score === undefined) return;

    const max = Number(question.max_score) || 0;
    if (max <= 0) return;
    const score = Math.min(Math.max(0, Number(result.score) || 0), max);
    const key = questionTopicKey(question);

    const cell = row.topics[key] || { score: 0, max: 0, percent: null };
    cell.score += score;
    cell.max += max;
    cell.percent = toPercent(cell.score, cell.max);
    row.topics[key] = cell;

    row.overall.score += score;
    row.overall.max += max;
    row.overall.percent = toPercent(row.overall.score, row.overall.max);
    row.answered += 1;
  });

  const topicList = [...topics.values()].sort((a, b) => a.name.localeCompare(b.name));
  const studentList = [...studentRows.values()].map((row) => {
    topicList.forEach((topic) => {
      if (!row.topics[topic.key]) row.topics[topic.key] = { score: 0, max: 0, percent: null };
    });
    return row;
  });

  const classByTopic = {};
  topicList.forEach((topic) => {
    let score = 0;
    let max = 0;
    const percents = [];
    studentList.forEach((row) => {
      const cell = row.topics[topic.key];
      if (cell?.percent === null || cell?.percent === undefined) return;
      score += cell.score;
      max += cell.max;
      percents.push(cell.percent);
    });
    classByTopic[topic.key] = {
      score,
      max,
      percent: toPercent(score, max),
      answered: percents.length,
      averageOfStudents:
        percents.length > 0
          ? Math.round(percents.reduce((sum, value) => sum + value, 0) / percents.length)
          : null,
    };
  });

  return { topics: topicList, students: studentList, classByTopic };
}

// Groups learners by topic where mastery is below the threshold. The group is
// the intervention unit a teacher can act on this week.
export function buildInterventionGroups({
  mastery,
  threshold = 60,
  className = '',
  subject = '',
  maxGroups = 12,
}) {
  if (!mastery) return [];

  const groups = mastery.topics
    .map((topic) => {
      const learners = mastery.students
        .map((row) => ({
          id: row.student.id,
          name: row.student.name,
          admissionNo: row.student.admission_no || '',
          percent: row.topics[topic.key]?.percent ?? null,
        }))
        .filter((entry) => entry.percent !== null && entry.percent < threshold)
        .sort((a, b) => a.percent - b.percent);

      if (learners.length === 0) return null;
      const classPercent = mastery.classByTopic[topic.key]?.percent ?? null;
      const average = Math.round(
        learners.reduce((sum, entry) => sum + entry.percent, 0) / learners.length
      );
      const critical = learners.filter((entry) => entry.percent < 40).length;

      return {
        topicKey: topic.key,
        topicName: topic.name,
        className,
        subject,
        learners,
        count: learners.length,
        average,
        classPercent,
        critical,
        severity: critical > 0 || average < 40 ? 'high' : 'medium',
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.count - a.count || a.average - b.average)
    .slice(0, maxGroups);

  return groups;
}

export function studentMasteryTopics(mastery, studentId, threshold = 60) {
  const row = mastery?.students.find((entry) => entry.student.id === studentId);
  if (!row) return [];
  return mastery.topics.map((topic) => {
    const cell = row.topics[topic.key] || { percent: null, score: 0, max: 0 };
    return {
      key: topic.key,
      name: topic.name,
      percent: cell.percent,
      score: cell.score,
      max: cell.max,
      band: masteryBand(cell.percent, threshold),
    };
  });
}

export const masteryTone = (percent, threshold = 60) => {
  if (percent === null || percent === undefined) return 'bg-muted/40 text-muted-foreground';
  if (percent >= 80) return 'bg-emerald-500/25 text-emerald-200 border-emerald-500/30';
  if (percent >= threshold) return 'bg-amber-500/20 text-amber-200 border-amber-500/30';
  return 'bg-red-500/25 text-red-200 border-red-500/30';
};
