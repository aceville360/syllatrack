// Pure per-learner calculations, kept free of React/PocketBase so they can be
// unit-tested. Scores are either raw marks out of an assessment's max_score or
// percentages (homework submissions), never mixed.

export const PASS_PERCENT = 50;
export const AT_RISK_AVERAGE = 50;
export const AT_RISK_COMPLETION = 60;

export function scorePercent(score, maxScore) {
  if (score === '' || score === null || score === undefined) return null;
  const numericScore = Number(score);
  const numericMax = Number(maxScore);
  if (!Number.isFinite(numericScore) || !Number.isFinite(numericMax) || numericMax <= 0) {
    return null;
  }
  return Math.round((numericScore / numericMax) * 100);
}

export function summarizeAssessmentResults(results, maxScore) {
  const percents = (results || [])
    .map((result) => scorePercent(result.score, maxScore))
    .filter((value) => value !== null);

  if (percents.length === 0) {
    return { count: 0, average: null, passCount: 0, failCount: 0, passRate: null };
  }

  const passCount = percents.filter((value) => value >= PASS_PERCENT).length;
  return {
    count: percents.length,
    average: Math.round(percents.reduce((sum, value) => sum + value, 0) / percents.length),
    passCount,
    failCount: percents.length - passCount,
    passRate: Math.round((passCount / percents.length) * 100),
  };
}

export function summarizeSubmissions(submissions) {
  const rows = submissions || [];
  const submitted = rows.filter((row) => row.submitted).length;
  const marked = rows.filter((row) => row.marked).length;
  const scores = rows
    .map((row) => (row.score === '' || row.score === null || row.score === undefined ? null : Number(row.score)))
    .filter((value) => value !== null && Number.isFinite(value) && value >= 0);

  return {
    total: rows.length,
    submitted,
    marked,
    completion: rows.length ? Math.round((submitted / rows.length) * 100) : null,
    averageScore: scores.length
      ? Math.round(scores.reduce((sum, value) => sum + value, 0) / scores.length)
      : null,
  };
}

export function summarizeStudent({
  results = [],
  assessmentsById = new Map(),
  submissions = [],
  homeworkById = new Map(),
}) {
  const scored = results
    .map((result) => {
      const assessment = assessmentsById.get(result.assessment_id);
      return {
        ...result,
        maxScore: assessment?.max_score ?? null,
        percent: scorePercent(result.score, assessment?.max_score),
      };
    })
    .filter((result) => result.percent !== null);

  const averagePercent = scored.length
    ? Math.round(scored.reduce((sum, result) => sum + result.percent, 0) / scored.length)
    : null;
  const passRate = scored.length
    ? Math.round((scored.filter((result) => result.percent >= PASS_PERCENT).length / scored.length) * 100)
    : null;

  const trackedSubmissions = submissions.filter((submission) =>
    homeworkById.has(submission.homework_id)
  );
  const completionPercent = trackedSubmissions.length
    ? Math.round(
        (trackedSubmissions.filter((submission) => submission.submitted).length /
          trackedSubmissions.length) *
          100
      )
    : null;

  return {
    assessmentsCount: scored.length,
    averagePercent,
    passRate,
    homeworkCount: trackedSubmissions.length,
    submittedCount: trackedSubmissions.filter((submission) => submission.submitted).length,
    completionPercent,
    atRisk:
      (averagePercent !== null && averagePercent < AT_RISK_AVERAGE) ||
      (completionPercent !== null && completionPercent < AT_RISK_COMPLETION),
  };
}

export function summarizeClass(students, summaryByStudentId) {
  const summaries = students
    .map((student) => summaryByStudentId.get(student.id))
    .filter(Boolean);

  const scored = summaries.filter((summary) => summary.averagePercent !== null);
  const withCompletion = summaries.filter((summary) => summary.completionPercent !== null);

  return {
    students: students.length,
    averagePercent: scored.length
      ? Math.round(scored.reduce((sum, summary) => sum + summary.averagePercent, 0) / scored.length)
      : null,
    completionPercent: withCompletion.length
      ? Math.round(
          withCompletion.reduce((sum, summary) => sum + summary.completionPercent, 0) /
            withCompletion.length
        )
      : null,
    atRisk: summaries.filter((summary) => summary.atRisk).length,
  };
}
