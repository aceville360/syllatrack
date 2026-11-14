# EMIS review → SyllaTrack integration notes

Reviewed document: **EMIS User Manual for Secondary Institutions** (Uganda,
MoES; 61 pages, SMS ONE). The manual describes a national school census and
compliance portal. SyllaTrack is a syllabus-coverage tracker, so the goal was
to adopt the parts of EMIS that make coverage trustworthy without copying the
ministry's whole workflow.

## Decision rule

Adopt a feature only when it answers one of:

1. **Who is being taught?** (learner identity and enrollment)
2. **Who is teaching what?** (teacher deployment)
3. **Did the syllabus get covered?** (coverage and returns)
4. **Can the school report the above credibly?** (institution identity and
   exports)

Everything else is deferred or omitted.

## Capability map

| EMIS manual area | Decision | SyllaTrack implementation |
| --- | --- | --- |
| Institution identification and particulars (2.9) | **Adopt** | School Settings → Institution: EMIS number, UNEB centre, ownership, level, phone, address, GPS, founded year. Printed on reports. |
| Baseline learner registration, single/web/Excel (2.10.1–2.10.4) | **Adopt** | Roster fields: admission no., LIN, sex, date of birth, admission date, guardian; CSV import already present. |
| Learner profile and academic-year views (2.10.5–2.10.7) | **Adapt** | Learner record card and promotion history on the student profile. No academic-year switch yet. |
| Learner transfers (2.10.9) | **Partial** | `enrollment_status = transferred` plus exit date/reason. No inter-school transfer/claim workflow. |
| Promotions and transitions (2.10.10–2.10.11) | **Adopt (promotion/graduation only)** | A real `st_academic_years` entity now anchors terms and promotions. "Promote class" updates the roster, writes `st_promotions` with `academic_year_id`; P7 can graduate. Cross-level transition (P7→S1) is out of scope. |
| Expected enrollments (2.10.14) | **Defer** | Active learner counts come from the roster; no separate expected-enrollment figure. |
| Learner summary form | **Adopt** | Reports & returns: enrollment by class and sex, totals, CSV. |
| Human resources / staff deployment (2.11) | **Adapt** | Existing staff invites/roles, timetable subject-teacher assignment, periods-per-teacher workload, and a per-class **form teacher**. No NIN verification, licensing, qualifications or payroll. |
| Infrastructure, facilities, instructional materials, health/meals, PE/sports, extra-curricular (2.12–2.17) | **Omit** | Not needed to judge syllabus coverage; would add data-entry burden without improving the core loop. |
| Finance and budgets (2.18) | **Omit** | Different product domain. |
| Governance / BOG (2.19) | **Omit** | Different product domain. |
| GPS location (2.20) | **Adopt (lightweight)** | Latitude/longitude on the institution profile. |
| EMIS data upload status (2.21) | **Adapt** | CSV exports for enrollment, attendance, coverage and workload. No ministry upload integration. |
| Publications, notices, circulars (2.22–2.23) | **Omit** | National communication channel, not school coverage. |
| User manager (2.24) | **Adapt** | Director/HOD/teacher roles, invite/reset/deactivate. No district/ministry user hierarchy. |
| EMIS support tickets (2.25) | **Omit** | Use normal product support. |
| Exam question → syllabus topic mapping (our extension) | **Add** | `st_exam_questions` maps each question to a topic; `st_question_results` stores per-learner per-question scores. These drive the mastery heatmap, learner topic profiles and intervention groups below 60%. |

## What this closed in our gaps

- **School identity** – reports can now carry the official school identifiers.
- **Learner lifecycle** – enrollment denominators exclude transferred, graduated
  and dropped learners, so coverage percentages are not inflated by stale
  roster entries.
- **Year rollover** – classes can be promoted/graduated with an audit trail
  instead of manually editing learners one by one.
- **Teacher deployment** – a timetable slot now names its teacher, enabling
  workload views and "who should have taught this?".
- **Termly returns** – printable/CSV enrollment, attendance (selected term range),
  coverage, workload and assessment summaries.
- **Mastery** – question-level scores now answer the question EMIS cannot: which
  topics a class or learner has actually mastered, and which groups need
  intervention this week.

## Still open (deliberately)

- cross-school transfers, learner claims, NIN/EMIS-number validation
- expected-enrollment reconciliation and year-over-year report comparison
- finance, infrastructure, health/meals, sports, governance registers
- bulk photo uploads and ministry-facing data submission
- OCR/import of paper exams into question-level scores (mastery capture is manual)

These can be added later as a separate "school administration" module without
changing the coverage model.
