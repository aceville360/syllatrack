// Weighted term progress: weekly homework, class assignments and the exam
// periods (beginning, mid and end of term) are combined into one score.

export const DEFAULT_ASSESSMENT_WEIGHTS = {
  homework: 10,
  class_assignment: 20,
  beginning_of_term: 20,
  mid_term: 20,
  end_of_term: 30,
};

export const ASSESSMENT_CATEGORY_LABELS = {
  homework: 'Weekly homework',
  class_assignment: 'Class assignments',
  beginning_of_term: 'Beginning-of-term exam',
  mid_term: 'Mid-term exam',
  end_of_term: 'End-of-term exam',
  other: 'Other assessments',
};

export const FINAL_EXAM_CATEGORIES = [
  'beginning_of_term',
  'mid_term',
  'end_of_term',
];

export const ASSESSMENT_CATEGORY_OPTIONS = [
  { value: 'class_assignment', label: 'Class assignment' },
  { value: 'beginning_of_term', label: 'Beginning of term exam' },
  { value: 'mid_term', label: 'Mid-term exam' },
  { value: 'end_of_term', label: 'End of term exam' },
  { value: 'other', label: 'Other' },
];

const num = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

export function normalizeAssessmentWeights(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const weights = {};
  Object.keys(DEFAULT_ASSESSMENT_WEIGHTS).forEach((key) => {
    const raw = source[key];
    const value =
      raw === undefined || raw === null || raw === ''
        ? DEFAULT_ASSESSMENT_WEIGHTS[key]
        : num(raw);
    weights[key] = Math.min(100, Math.max(0, value));
  });
  return weights;
}

export function weightsTotal(weights) {
  return Object.values(normalizeAssessmentWeights(weights)).reduce(
    (sum, value) => sum + value,
    0
  );
}

function percent(score, max) {
  if (!max || max <= 0) return null;
  return Math.round((Math.max(0, score) / max) * 100);
}

export function homeworkCategory(homework = [], submissions = []) {
  const byHomework = new Map(submissions.map((row) => [row.homework_id, row]));
  const scores = [];
  homework.forEach((entry) => {
    const submission = byHomework.get(entry.id);
    if (!submission || submission.score === '' || submission.score === null || submission.score === undefined) {
      return;
    }
    const value = Number(submission.score);
    if (Number.isFinite(value)) scores.push(Math.min(100, Math.max(0, value)));
  });

  return {
    percent:
      scores.length > 0
        ? Math.round(scores.reduce((sum, value) => sum + value, 0) / scores.length)
        : null,
    count: scores.length,
    detail: `${scores.length} marked`,
  };
}

export function assessmentCategory(assessments = [], results = [], category) {
  const assessmentIds = new Set(
    assessments.filter((assessment) => assessment.category === category).map((a) => a.id)
  );
  let score = 0;
  let max = 0;
  let count = 0;

  results.forEach((result) => {
    if (!assessmentIds.has(result.assessment_id)) return;
    const assessment = assessments.find((entry) => entry.id === result.assessment_id);
    if (!assessment) return;
    if (result.score === null || result.score === undefined || result.score === '') return;
    score += num(result.score);
    max += num(assessment.max_score);
    count += 1;
  });

  return {
    percent: max > 0 ? Math.round((score / max) * 100) : null,
    count,
    detail: count > 0 ? `${count} score${count === 1 ? '' : 's'}` : 'No data',
  };
}

export function buildWeightedBreakdown({
  assessments = [],
  results = [],
  homework = [],
  submissions = [],
  weights = DEFAULT_ASSESSMENT_WEIGHTS,
}) {
  const normalized = normalizeAssessmentWeights(weights);
  const homeworkRow = homeworkCategory(homework, submissions);
  const categories = [
    {
      key: 'homework',
      label: ASSESSMENT_CATEGORY_LABELS.homework,
      weight: normalized.homework,
      ...homeworkRow,
    },
    ...['class_assignment', 'beginning_of_term', 'mid_term', 'end_of_term'].map((key) => ({
      key,
      label: ASSESSMENT_CATEGORY_LABELS[key],
      weight: normalized[key],
      ...assessmentCategory(assessments, results, key),
    })),
  ];

  const available = categories.filter(
    (category) => category.percent !== null && category.weight > 0
  );
  const availableWeight = available.reduce((sum, category) => sum + category.weight, 0);
  const total =
    availableWeight > 0
      ? Math.round(
          available.reduce((sum, category) => sum + category.percent * category.weight, 0) /
            availableWeight
        )
      : null;

  const examCategories = categories.filter((category) =>
    FINAL_EXAM_CATEGORIES.includes(category.key)
  );
  const availableExams = examCategories.filter(
    (category) => category.percent !== null && category.weight > 0
  );
  const examWeight = availableExams.reduce((sum, category) => sum + category.weight, 0);
  const finalTotal =
    examWeight > 0
      ? Math.round(
          availableExams.reduce((sum, category) => sum + category.percent * category.weight, 0) /
            examWeight
        )
      : null;

  return {
    categories: categories.map((category) => ({
      ...category,
      weightedPoints:
        category.percent !== null && category.weight > 0
          ? Math.round(category.percent * category.weight) / 100
          : null,
    })),
    final: {
      total: finalTotal,
      categories: examCategories.map((category) => ({
        ...category,
        normalizedWeight:
          category.percent !== null && category.weight > 0 && examWeight > 0
            ? Math.round((category.weight / examWeight) * 1000) / 10
            : null,
        weightedPoints:
          category.percent !== null && category.weight > 0 && examWeight > 0
            ? Math.round(
                (category.percent * (category.weight / examWeight) * 100) / 100
              ) / 100
            : null,
      })),
      availableWeight: examWeight,
    },
    // Kept as the "all work" progress score; not used for the final report grade.
    total,
    availableWeight,
    configuredWeight: Object.values(normalized).reduce((sum, value) => sum + value, 0),
  };
}
