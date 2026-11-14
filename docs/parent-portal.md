# Parent portal and communications

## What parents get

- Parent account with email/password, email verification and password reset.
- Request to link a child by school + admission number or LIN.
- School approval before any child data is visible.
- Multi-child switcher.
- For each child:
  - published report cards (final exam grade + progress indicators)
  - attendance summary
  - school announcements
  - notification preferences (email / in-portal)
- Report cards open in the portal; the private token link remains available as
  an alternative for parents without accounts.

## Account and link flow

1. Parent registers at `/parent/register`.
2. Verification email goes to `/parent/verify`.
3. Parent signs in at `/parent/login`.
4. Parent requests a learner link with school, admission number/LIN and
   relationship.
5. Director/HOD reviews at **Parent Links** (`/parent-links`).
6. Only after approval does `/parent/child/:studentId/dashboard` return data.

Parent auth lives in the separate `st_parents` collection. A parent session uses
a separate auth store so it never overwrites a staff session in the same browser.

## Announcements

- School Settings → Announcements (`/announcements`, director/HOD) publishes a
  message to everyone, all parents, or one class.
- The parent portal only returns `published` announcements for the learner's
  school and class.
- Parents can toggle email/in-portal notification preferences.
- Publishing a report card creates an in-portal notification for every approved
  parent. If the parent has `notify_email` enabled, the school also emails the
  private report-card link automatically. This uses the same
  `st_portal_deliveries` row and link as the staff **Portal delivery** action.
- If staff later resend the same report card to the same address, the delivery
  hook marks the duplicate as `skipped` instead of emailing twice.
- Publishing an announcement creates an in-portal notification for every
  approved parent in its audience and emails those with `notify_email` enabled.
- Parents can mark notifications read from the portal.
- Parents can opt in to SMS and WhatsApp and store separate phone/WhatsApp
  numbers. Twilio is used when `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` and the
  relevant sender are configured; otherwise the channel is recorded as
  `skipped` (never silently dropped).

## Security

- Every parent API call verifies the parent token and an approved link for the
  requested learner. Parent-supplied IDs are never trusted.
- Parent auth rules restrict the parent to its own record.
- Link approval is recorded with reviewer and timestamp.
- Report cards remain snapshots; parents never receive the live learner record.

## Limitations

- Parent registration is email/password + verification, not phone OTP yet.
- No parent-initiated unlink request; school can delete the link.
- SMS/WhatsApp delivery is wired to Twilio, but requires a school/provider
  account. WhatsApp business-initiated messages may require an approved template
  depending on the sender and account.
- No scheduled/bulk announcement email yet.
- No parent messaging/teacher chat.


## SMS and WhatsApp setup

Add to `.env`:

```
TWILIO_ACCOUNT_SID=...
TWILIO_AUTH_TOKEN=...
TWILIO_SMS_FROM=+256...
TWILIO_WHATSAPP_FROM=whatsapp:+256...
```

Then restart PocketBase. Parents opt in from the portal and provide their
numbers. Each notification records `sms_status` / `whatsapp_status` as `sent`,
`failed` or `skipped`, with the provider error when applicable.

WhatsApp uses Twilio's Messages API. Free-form messages work in the Twilio
sandbox or inside an active 24-hour customer-service window; business-initiated
messages generally need an approved WhatsApp template. A template-based sender
can be added without changing the parent portal.
