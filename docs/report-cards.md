# Report cards and portal delivery

## Workflow

1. Open **Report Cards** (`/report-cards`).
2. Choose class, academic year and term. The period picker is independent of the
   sidebar's current term, so a school can reprint an older term.
3. Pick a learner to preview the report card.
4. **Edit remarks**:
   - write a custom class-teacher/head-teacher comment, or
   - click **Generate from results** for a deterministic draft based on the
     overall average, attendance, homework completion and weakest topics.
     Edit the draft freely before saving.
5. **Batch print class** opens `/report-cards/batch`, renders one page per active
   learner and prints/saves the whole class as a PDF pack. **Generate missing
   comments** fills blank teacher/head comments for the class. **Publish & email
   class** publishes every learner's snapshot and emails the guardian address;
   “Resend emails” includes learners already emailed.
6. **Portal delivery** stores a JSON snapshot behind a private token. Choose an
   expiry (7/30/90 days or never), copy the link, or email it to the guardian.
   The public page is `/portal/report-card/:token`. Revoke a link to invalidate
   it immediately; republishing after revocation creates a new token.

## What is stored

`st_report_cards` stores one row per learner/term/academic year:

- conduct, teacher comment, head comment
- `published`, `portal_token`, `published_at`, `portal_expires_at`
- `portal_view_count`, `portal_last_viewed_at`
- `portal_sent_to`, `portal_sent_at`, `revoked_at`
- `snapshot` — the exact published card (subject rows, attendance, mastery,
  remarks, school/learner display fields)

Publishing reuses the existing token; **Renew/Republish** refreshes the snapshot
and expiry. **Revoke** marks the card unpublished and clears the token, so the
old URL immediately stops working. Emails are queued through
`st_portal_deliveries`; a PocketBase hook sends the link via the configured SMTP
and records `sent`/`failed` on the delivery row. The public API checks expiry,
returns `410` for expired links, and increments view tracking. It only returns
the snapshot, never the learner record or other school data.

## Grades and weighted score

A: 80%+, B: 70%+, C: 60%+, D: 50%+, E: below 50%. Subject percentages are
weighted by the total marks across the term's assessments in that subject.

The overall figure on the report card is the **final report grade** from
[weighted-assessment.md](weighted-assessment.md): only the beginning, mid and
end-of-term exams, normalised across the exams that have scores.

The report card also shows a **Progress indicators** section for weekly homework
and class assignments. These inform teachers and parents about effort and where
to improve, but are explicitly not part of the final grade.

## Limitations

- Batch publish/email is manual and term-based; there is no scheduled/recurring
  delivery job yet.
- Portal recipients do not have parent accounts; the link is the credential.
- Guardian emails come from the learner record; bulk upload accepts a Guardian
  Email column.
- Comments are template-generated, not AI; they deliberately cite grades,
  attendance and topic mastery so a teacher can edit quickly.
- Delivery rows are retained as a simple log; the batch page summarises
  published/emailed/skipped/failed counts.
