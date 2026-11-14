# Email delivery test record

## 14 November 2026 — SMTP integration verified

PocketBase was temporarily pointed at a real SMTP test service (Ethereal Email),
then a parent account was registered through `/parent/register`.

Observed:

- SMTP authenticated over port 587 and accepted the message.
- The message arrived in the Ethereal inbox.
- Subject: `Verify your SyllaTrack parent account`.
- Recipient and HTML verification link were correct.
- The link pointed at `/parent/verify?token=...`.

The test account and credentials were removed, and PocketBase was restored to the
local development sink on `127.0.0.1:1025`.

This verifies the SMTP transport, authentication, sender, HTML body and
verification link. It does **not** verify a school's production domain reputation,
SPF/DKIM/DMARC alignment or inbox placement. Run the same flow against the
school's SMTP provider before launch:

1. register a parent;
2. open the verification link;
3. request a password reset;
4. publish a report card and confirm the private link email;
5. publish an announcement and confirm delivery.

## Local development

`scripts/dev.sh` starts `scripts/dev-mailbox.mjs` on port 1025; messages are
written to `.dev-mailbox/`. This sink has no TLS or authentication and must never
be used in production.
