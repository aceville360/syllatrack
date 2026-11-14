# Adoption and usage analytics

Director/HOD dashboard at `/analytics` backed by `GET /hcgi/api/analytics?days=7|30|90`.

## Metrics

- **Teacher adoption** — teachers/HODs with at least one lesson, assessment,
  homework or attendance entry in the period.
- **Lessons logged** — lesson-log entries created in the period.
- **Assessments** — assessment entries created in the period, plus homework tasks.
- **Report cards published** — published report cards in the period.
- **Parents linked** — approved parent links and distinct learners covered.
- **Portal views** — sum of portal view counts on published report cards.
- **Lesson coverage** — classes with at least one lesson entry / all classes.
- **Daily activity** — lessons, assessments and homework entered by day.
- **Class activity** — lessons/assessments/homework/teacher counts per class.
- **Teacher activity** — top teachers by recorded entries.
- **Notification delivery** — sent/skipped/failed counts for email, SMS and
  WhatsApp.

## Notes

- The API aggregates on the server; the page does not download full school
  collections.
- Usage is measured by **record creation time**, so backfilled historical lesson
  dates still count as adoption in the period.
- `days` values other than 7/30/90 fall back to 30.
- Director/HOD only; teachers receive 403.
- Demo data was seeded in one batch, so the daily chart shows a single activity
  spike on the seed date — real usage will spread across school days.
