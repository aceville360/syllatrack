# SchoolPay review: what to borrow for SyllaTrack

Reviewed the public SchoolPay parent-portal login and API documentation. The
parent portal itself requires a phone-number login, so the assessment below is
based on the public login page, the published SchoolPay feature description and
the transaction API docs.

**Status:** Phase A (parent accounts, child link approval, multi-child portal,
published report cards/attendance/announcements) and Phase C (announcements and
notification preferences) are implemented. Fees integration was explicitly
excluded.

## What SchoolPay does

Publicly observable / documented:

- Parent portal login by **phone number**.
- A **request to add a student** flow (the login page links to it).
- Outstanding fee balances, transaction history and receipts.
- Payment through MTN MoMo, Airtel Money, banks and agents using a per-student
  payment code.
- Fee payment plans and percentage locks.
- SMS/announcements to parents.
- Exam performance/results.
- School-side ERP: reconciliation, billing, accounting, procurement, payroll,
  e-learning, exams and report cards.
- APIs for transaction sync, ad-hoc payment requests and webhooks.

## Fit with SyllaTrack

SyllaTrack's centre of gravity is syllabus coverage, progress and report cards.
The useful SchoolPay lesson is the **parent experience**, not its finance ERP.

### Adopt now (fits the core)

1. **Parent accounts with OTP/email login**
   A real parent identity instead of only a report-card token link. A parent can
   return to a portal inbox and see all children.

2. **Link-child request + school approval**
   Parent searches/enters a learner, requests access, school approves. Store
   relationship and approval status. This mirrors SchoolPay's "request to add
   student" while keeping school control.

3. **Multi-child dashboard**
   A child switcher and a dashboard with:
   - published report cards
   - attendance
   - homework / progress indicators
   - topic mastery and weighted progress
   - timetable/calendar
   - school announcements.

4. **Document inbox**
   Report cards, receipts and term documents downloadable from the portal.

5. **Notifications**
   In-app and email first; SMS/WhatsApp later. Notify on report-card publication,
   attendance concerns, mastery intervention groups and announcements.

### Integrate later (read-only finance)

6. **Fees statement, not a payment processor**
   Add per-learner fee accounts, term bills and a read-only payment history
   imported from SchoolPay via its Sync API/webhook. Show:
   - billed / paid / balance
   - receipt number, date, channel
   - downloadable receipt.

   Deep-link parents to SchoolPay to pay. Do **not** collect card or mobile-money
   credentials in SyllaTrack.

7. **Student payment code mapping**
   Store the SchoolPay payment code on the learner; match transactions by
   `studentPaymentCode` and registration number. Keep the external receipt
   unique for idempotent imports.

8. **Optional payment plans**
   Only if schools ask. A plan is a billing policy, not a learning feature; keep
   it separate from academic records.

### Do not copy

- Becoming the payment gateway/reconciliation engine (licensing, settlement,
  refunds, chargebacks, mobile-money compliance).
- Percentage locks that **block report cards or learning records** because fees
  are unpaid. Keep academic access separate from finance status; expose a fee
  status to the school, not a lockout.
- Payroll, procurement, accounting, e-learning, full ERP scope.
- Bulk SMS without a cost/consent model.

## Suggested roadmap

### Phase A — Parent portal (next)

- `st_parents` auth collection (phone/email + OTP).
- `st_parent_links`: parent, student, school, relationship,
  `pending|approved|rejected`, approved_by/at.
- Parent portal routes: login, child request, dashboard, report cards,
  attendance, progress, announcements.
- Director approval screen for link requests.
- Email/in-app notification when a report card is published.

### Phase B — Fees read-only

- `st_fee_invoices` (term bill) and `st_fee_payments` (synced SchoolPay rows).
- `schoolpay_payment_code` on the learner.
- SchoolPay Sync API or webhook receiver in the API server; verify signatures;
  store secrets per school; never client-side.
- Parent portal "Fees" tab: balance, history, receipts, pay-on-SchoolPay link.
- Reconciliation view for the bursar/director.

### Phase C — Communication

- Announcements by school/class.
- Notification preferences (email/SMS/WhatsApp).
- Optional SMS gateway with per-school sender/cost controls.

## Data and security notes

- Parents must only ever read approved linked learners, even if they guess IDs.
- Store SchoolPay API passwords and webhook secrets server-side, encrypted; use
  the documented hash/signature checks.
- Webhooks are single-attempt in SchoolPay's documented flow, so also support
  pull-based sync and idempotent receipt imports.
- Keep finance data auditable: external receipt id, raw payload, imported_at,
  matched learner, match confidence.
- Do not gate report cards on payment; if a school insists, make it an explicit
  policy flag and show the reason to the parent.

## Source links

- [SchoolPay parent portal login](https://schoolpay.co.ug/ParentPortal/parent-request/index)
- [SchoolPay API documentation](https://www.schoolpay.co.ug/apidocumentation)
- [SchoolPay feature summary (Nilepost)](https://nilepost.co.ug/education/185749/service-cops-releases-major-upgrade-to-schoolpay-erp-that-revolutionarizes-educational-institutions-management-solution)
