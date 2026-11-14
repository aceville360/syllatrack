# Weighted term assessment

A learner's term result has two layers:

- **Final report grade** — only the beginning-of-term, mid-term and end-of-term
  exams. These are normalised across the exams that have scores. This is the
  grade printed on the parent report card.
- **Progress picture** — weekly homework and class assignments. These show
  learning habits, continuous effort and where to improve; they do **not**
  change the final report grade.

## Components

| Component | Source | Default weight |
| --- | --- | --- |
| Weekly homework | average of marked homework scores (0–100) | 10% |
| Class assignments | all assessments with category `class_assignment` | 20% |
| Beginning-of-term exam | assessments with category `beginning_of_term` | 20% |
| Mid-term exam | assessments with category `mid_term` | 20% |
| End-of-term exam | assessments with category `end_of_term` | 30% |

The weights are configured per school in **School Settings → Assessment**.
They must add up to 100%.

## Formula

For each category:

```
category % = sum(learner score across that category) / sum(max score) × 100
```

Final report grade:

```
final % = Σ(exam % × exam weight) / Σ(exam weights with data)
```

This normalises the exam weights. With BOT 20, mid 20 and EOT 30, the final
grade is weighted 28.6% / 28.6% / 42.9% across the three exam periods.

Progress score (shown separately, never printed as the final grade):

```
progress % = Σ(category % × weight) / Σ(weights of categories with data)
```

Missing categories are excluded rather than counted as zero, so a class with
only homework and a mid-term still gets a meaningful progress overview.

## Data model

- `st_assessments.category` — `class_assignment`, `beginning_of_term`,
  `mid_term`, `end_of_term` or `other`.
- `st_school_settings.assessment_weights` — JSON weights.
- Homework stays in `st_homework` / `st_homework_submissions`; the homework
  category is the average of marked weekly scores.
- The report card stores the category breakdown and weighted total in the
  published snapshot so the parent sees the same result later.

## Where it appears

- Report Cards — **Final term assessment** table (BOT/mid/EOT only) and a
  separate **Progress indicators** table for homework and class assignments.
- Batch report cards — same weighted calculation for every learner.
- Settings → Assessment — weights editor with a 100% validation.
- Demo seed: `scripts/seed-assessment-weights.mjs` assigns the existing exams to
  beginning/end of term and creates a class assignment + mid-term per
  class/subject.

## Limitations

- The final report grade is one figure across all subjects; per-subject
  exam-weighted breakdowns are not charted yet.
- Homework uses the marked score percentage; completion is reported separately.
- Category weights are school-wide, not per class or subject.
