// Template-based report-card comment generation. Deliberately deterministic:
// teachers can regenerate or edit the result before publishing.

const firstName = (name) => String(name || 'The learner').trim().split(/\s+/)[0];

const listPhrase = (items) => {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
};

export function generateTeacherComment({
  studentName,
  overall,
  attendanceRate,
  homeworkRate,
  topics = [],
  threshold = 60,
}) {
  const name = firstName(studentName);
  const parts = [];

  if (overall === null || overall === undefined) {
    parts.push(`${name} has no recorded assessment average for this term.`);
  } else if (overall >= 80) {
    parts.push(`${name} has had an excellent term with an overall average of ${overall}%.`);
  } else if (overall >= 60) {
    parts.push(`${name} has made steady progress with an overall average of ${overall}%.`);
  } else {
    parts.push(
      `${name} needs a focused start next term; the overall average is ${overall}%.`
    );
  }

  const strengths = topics
    .filter((topic) => topic.percent !== null && topic.percent >= 80)
    .sort((a, b) => b.percent - a.percent)
    .slice(0, 2);
  if (strengths.length > 0) {
    parts.push(`Strong work in ${listPhrase(strengths.map((topic) => topic.name))}.`);
  }

  const gaps = topics
    .filter((topic) => topic.percent !== null && topic.percent < threshold)
    .sort((a, b) => a.percent - b.percent)
    .slice(0, 2);
  if (gaps.length > 0) {
    parts.push(
      `Please revise ${listPhrase(
        gaps.map((topic) => `${topic.name} (${topic.percent}%)`)
      )} during the break.`
    );
  }

  if (attendanceRate !== null && attendanceRate !== undefined && attendanceRate < 80) {
    parts.push(`Attendance was ${attendanceRate}%; regular attendance will help.`);
  }
  if (homeworkRate !== null && homeworkRate !== undefined && homeworkRate < 70) {
    parts.push(`Homework completion was ${homeworkRate}%; please submit all tasks next term.`);
  }

  if (parts.length === 1) parts.push('Keep working consistently next term.');
  return parts.join(' ');
}

export function generateHeadComment({ overall, attendanceRate }) {
  if (overall === null || overall === undefined) {
    return 'Keep working steadily next term.';
  }
  if (overall >= 80 && (attendanceRate === null || attendanceRate >= 80)) {
    return 'Excellent progress. Keep up the good work.';
  }
  if (overall >= 60) {
    return 'Good progress. Aim higher next term.';
  }
  return 'More effort is needed next term; the school will follow up.';
}
