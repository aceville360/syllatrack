// Termly report-card calculations.

export const GRADE_BOUNDARIES = [
  { grade: 'A', min: 80 },
  { grade: 'B', min: 70 },
  { grade: 'C', min: 60 },
  { grade: 'D', min: 50 },
  { grade: 'E', min: 0 },
];

export function gradeForPercent(percent) {
  if (percent === null || percent === undefined || !Number.isFinite(Number(percent))) {
    return '—';
  }
  const value = Number(percent);
  return GRADE_BOUNDARIES.find((band) => value >= band.min)?.grade || 'E';
}

export function buildSubjectRows({
  assessments = [],
  results = [],
  subjects = [],
  teacherBySubject = {},
}) {
  const assessmentById = new Map(assessments.map((assessment) => [assessment.id, assessment]));
  const resultsByAssessment = new Map();
  results.forEach((result) => {
    const bucket = resultsByAssessment.get(result.assessment_id) || [];
    bucket.push(result);
    resultsByAssessment.set(result.assessment_id, bucket);
  });

  return subjects.map((subject) => {
    const subjectAssessments = assessments.filter((assessment) => assessment.subject === subject);
    let score = 0;
    let max = 0;
    let count = 0;

    subjectAssessments.forEach((assessment) => {
      const subjectResults = resultsByAssessment.get(assessment.id) || [];
      subjectResults.forEach((result) => {
        if (result.score === null || result.score === undefined) return;
        score += Number(result.score) || 0;
        max += Number(assessment.max_score) || 0;
        count += 1;
      });
    });

    const percent = max > 0 ? Math.round((score / max) * 100) : null;
    return {
      subject,
      assessments: subjectAssessments.length,
      scores: count,
      percent,
      grade: gradeForPercent(percent),
      teacher: teacherBySubject[subject] || '',
    };
  });
}

export function overallFromSubjectRows(rows = []) {
  let score = 0;
  let max = 0;
  rows.forEach((row) => {
    if (row.percent === null || row.percent === undefined) return;
    // Weight by score count is close enough for a report-card average; use the
    // subject percentage average when all subjects are equally weighted.
    score += row.percent;
    max += 1;
  });
  return max > 0 ? Math.round(score / max) : null;
}

export function attendanceSnapshot(summary = {}) {
  return {
    present: summary.present || 0,
    late: summary.late || 0,
    absent: summary.absent || 0,
    excused: summary.excused || 0,
    total: summary.total || 0,
    rate: summary.rate ?? null,
  };
}

export function masteryOverall(mastery, studentId) {
  const row = mastery?.students?.find((entry) => entry.student.id === studentId);
  return row?.overall?.percent ?? null;
}
