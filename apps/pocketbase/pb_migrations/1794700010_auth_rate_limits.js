/// <reference path="../pb_data/types.d.ts" />
// Per-endpoint auth rate limits for the st_users collection. PocketBase's
// defaults target a collection named "users", so without this the reset/OTP
// endpoints only had the broad guest limits.
migrate((app) => {
  const settings = app.settings();
  const rules = settings.rateLimits.rules || [];

  const ensureRule = (label, duration, maxRequests, audience = "") => {
    const exists = rules.some(
      (rule) => rule.label === label && (rule.audience || "") === audience
    );
    if (!exists) {
      rules.push({ label, audience, duration, maxRequests });
    }
  };

  ensureRule("POST /api/collections/st_users/auth-with-password", 300, 10);
  ensureRule("POST /api/collections/st_users/auth-with-otp", 300, 10);
  ensureRule("POST /api/collections/st_users/request-otp", 3600, 10);
  ensureRule("POST /api/collections/st_users/request-password-reset", 3600, 5);
  ensureRule("POST /api/collections/st_users/confirm-password-reset", 3600, 10);

  settings.rateLimits.rules = rules;
  settings.rateLimits.enabled = true;
  app.save(settings);
}, (app) => {
  // Keep the limits on rollback; they are harmless if the app is reverted.
});
