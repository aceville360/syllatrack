# Production publication checklist

## Current status

The application is usable in a **private pilot** or demo environment. It is not
yet ready for an unrestricted public launch without the items below.

## Blockers before public launch

### 1. Environment file

There is no `.env` in this checkout. Create one from `.env.example` and set at
least:

```env
DOMAIN=school.example.com
APP_URL=https://school.example.com
PB_SUPERUSER_EMAIL=...
PB_SUPERUSER_PASSWORD=...       # long, unique
PB_ENCRYPTION_KEY=...            # stable, backed up
SMTP_HOST=...
SMTP_PORT=587
SMTP_USERNAME=...
SMTP_PASSWORD=...
SMTP_FROM_ADDRESS=no-reply@school.example.com
SEED_DEMO_DATA=false
OPENAI_API_KEY=...
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4o-mini
```

Optional SMS/WhatsApp: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`,
`TWILIO_SMS_FROM`, `TWILIO_WHATSAPP_FROM`.

`APP_URL` is used in parent verification/reset links, report-card emails and AI
image URLs. It must be the public HTTPS origin, not localhost.

### 2. Container build is unverified

The Caddyfile has been syntax-validated and adapted successfully with Caddy
2.11.9. The Docker image build still has not run because this workspace has no
Docker daemon. Build and boot must be tested on the target host:

```bash
docker compose build
docker compose up -d
docker compose ps
docker compose logs --tail=100 api pocketbase caddy
curl -fsS https://school.example.com/hcgi/api/health
curl -fsS https://school.example.com/hcgi/platform/api/health
```

DNS must point at the server and ports 80/443 must be open before Caddy can
issue TLS certificates.

### 3. Demo accounts and demo school

Demo users and the demo school are now **opt-in**. With
`SEED_DEMO_DATA=false`, a fresh database contains no demo school, staff, classes
or learners. This was verified by booting PocketBase against an empty data
directory: 0 schools, 0 staff, 0 classes, 0 learners, and the known demo login
was rejected.

A database copied from this workspace still contains the Sankara demo data. For
a public launch, use a **fresh `pb_data` volume** or remove the demo school and
staff before creating the real director account. Never publish the current demo
database as-is.

### 4. Email delivery

Parent verification, password reset and report-card emails need working SMTP.
The mail path was verified end-to-end through a real SMTP test provider
(Ethereal): PocketBase authenticated, sent a parent verification email and the
message arrived with the correct verification link. See
[docs/email-test.md](email-test.md). The local dev sink also receives
verification, reset and report-card messages.

Still test against the **school's production SMTP provider**:

1. register a parent;
2. receive and open the verification link;
3. reset the password;
4. publish a report card and confirm the private link email arrives;
5. publish an announcement and confirm email delivery;
6. check SPF/DKIM/DMARC and spam placement for the school domain.

### 5. AI assistant

`OPENAI_API_KEY` must be set in the **api** container. Without it, the chat shows
a configuration error. Test streaming, image uploads and history after setting
the key. The old AI provider is no longer used at runtime.

### 6. Legal and child-data requirements

Legal pages now exist at `/privacy`, `/terms` and `/data-processing`, and school
and parent signup require explicit consent. They cover children's data, AI,
subprocessors, retention and deletion.

Before collecting real learner/parent data:

- have counsel review the legal text and replace the placeholder contact
  addresses;
- confirm the school's authority to share learner data;
- sign the school/SyllaTrack data-processing agreement;
- define the school's retention and deletion schedule;
- make sure the public Privacy/Terms/Data Processing links are reachable.

### 7. Backups and operations

- back up `pb_data` (database, uploads) on a schedule;
- test a restore;
- monitor disk space, container health and logs;
- keep `PB_ENCRYPTION_KEY` stable and stored in a secrets manager;
- rotate the superuser password and SMTP/OpenAI/Twilio secrets;
- configure a process alert for failed email/SMS delivery.

### 8. Security review

- remove/rotate the demo director and teacher accounts;
- confirm parent link approval is restricted to director/HOD;
- confirm report cards are only visible when published;
- check token lifetime and staff deactivation behavior;
- run `scripts/bug-sweep.mjs` against the public URL;
- run `scripts/smoke.mjs --base https://school.example.com` for director and
  teacher roles.

## Accepted limitations for a pilot

- no billing/subscriptions (intentionally dropped);
- no server-side PDF generation (browser print is the report-card path);
- SMS/WhatsApp require Twilio credentials and WhatsApp template approval;
- analytics uses record-creation time, not historical lesson dates;
- no scheduled report-card delivery or parent↔teacher messaging.

## Recommended launch sequence

1. Provision a VPS with Docker, a domain and TLS.
2. Start with a fresh `pb_data` volume and `SEED_DEMO_DATA=false`.
3. Complete SMTP and email tests.
4. Create the real director/school through signup, then add staff.
5. Run the bug sweep and both role smokes against the public URL.
6. Onboard one class as a pilot; keep the demo school removed.
7. Publish publicly only after the legal pages and backup/restore drill.
