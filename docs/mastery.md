# Mastery: exam questions → syllabus topics

SyllaTrack's core is syllabus coverage. Mastery extends that from "was it
taught?" to "was it learned?" without replacing the coverage model.

## Data model

- `st_exam_questions` — one row per exam question:
  `assessment_id`, `question_no`, `topic_id`, `topic_name`, `curriculum_key`,
  `max_score`, `order_index`.
- `st_question_results` — one row per learner × question:
  `assessment_id`, `question_id`, `student_id`, `score`.
- The whole-assessment result in `st_assessment_results` is kept in sync when
  question scores are saved (sum of entered question scores).

## Mastery formula

For one learner and topic:

```
mastery = sum(question score for that topic) / sum(question max for that topic) × 100
```

- Missing answers are **unknown**, not zero, so a learner is not penalised for a
  score that was never entered.
- Class topic mastery is the aggregate score / aggregate max across learners who
  answered.
- The heatmap colours: ≥80% secure, 60–79% developing, <60% critical.

## Intervention grouping

For each class + subject + topic, learners below 60% are grouped together. The
group shows count, group average, class average and severity. A group with any
learner below 40% or a group average below 40% is a priority. This is the unit a
teacher can act on: "7 learners below 60% in P7 Science / Biotechnology".

## Where it appears

- `/mastery` — class heatmap, topic summary, intervention groups, learner
  drill-down, and the mapping/score entry dialog.
- Assessments page — "Map questions" on each assessment.
- Learner profile — "Topic mastery" bars across all mapped exams.
- Alerts — mastery-gap alerts sorted above routine operational alerts, with a
  direct link back to the dashboard.
- Dashboard — "Mastery dashboard" shortcut.

## Current limitations

- Question mapping and scores are entered manually; no OCR or UNEB import.
- The 60% threshold is fixed in the UI (`st_school_settings.mastery_threshold`
  exists for a future settings control).
- Cross-term trend lines and per-question difficulty statistics are not built
  yet.
