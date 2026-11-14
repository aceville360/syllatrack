/// <reference path="../pb_data/types.d.ts" />
// Auth delivery settings: SMTP from the environment, SyllaTrack-branded reset
// and OTP emails, and cleanup of the placeholder Google provider so the UI only
// offers sign-in options that actually work.
//
// Environment:
//   APP_URL              public app URL used in email links
//   SMTP_HOST/PORT/...   enables SMTP when SMTP_HOST is set
//   GOOGLE_CLIENT_ID     enables the Google button when paired with the secret
//   GOOGLE_CLIENT_SECRET
migrate((app) => {
  const settings = app.settings();

  const appUrl = $os.getenv("APP_URL");
  if (appUrl) settings.meta.appURL = appUrl;
  settings.meta.appName = $os.getenv("APP_NAME") || "SyllaTrack";
  settings.meta.senderName = $os.getenv("SMTP_FROM_NAME") || "SyllaTrack";
  settings.meta.senderAddress =
    $os.getenv("SMTP_FROM_ADDRESS") || "no-reply@syllatrack.local";

  const smtpHost = $os.getenv("SMTP_HOST");
  if (smtpHost) {
    settings.smtp.enabled = true;
    settings.smtp.host = smtpHost;
    settings.smtp.port = Number($os.getenv("SMTP_PORT") || 587);
    settings.smtp.username = $os.getenv("SMTP_USERNAME") || "";
    settings.smtp.password = $os.getenv("SMTP_PASSWORD") || "";
    settings.smtp.authMethod = $os.getenv("SMTP_AUTH_METHOD") || "";
    settings.smtp.tls = $os.getenv("SMTP_TLS") === "1";
    settings.smtp.localName = $os.getenv("SMTP_LOCAL_NAME") || "";
  }

  app.save(settings);

  const collection = app.findCollectionByNameOrId("st_users");

  collection.passwordResetToken.duration = 3600;
  collection.resetPasswordTemplate.subject = "Reset your SyllaTrack password";
  collection.resetPasswordTemplate.body =
    '<div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;color:#0f172a">' +
    '<h2 style="margin:0 0 16px">Reset your password</h2>' +
    '<p>Hello,</p>' +
    '<p>We received a request to reset the password for your SyllaTrack account.</p>' +
    '<p style="margin:24px 0">' +
    '<a href="{APP_URL}/reset-password?token={TOKEN}" ' +
    'style="background:#2563eb;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;display:inline-block">' +
    "Choose a new password</a>" +
    "</p>" +
    '<p>This link expires in one hour. If you did not request a reset, you can ignore this email.</p>' +
    '<p style="color:#64748b;font-size:13px">If the button does not work, copy this link into your browser:<br/>{APP_URL}/reset-password?token={TOKEN}</p>' +
    "</div>";

  collection.otp.emailTemplate.subject = "Your SyllaTrack sign-in code";
  collection.otp.emailTemplate.body =
    '<div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;color:#0f172a">' +
    "<h2 style=\"margin:0 0 16px\">Your sign-in code</h2>" +
    "<p>Hello,</p>" +
    '<p>Use this code to sign in to SyllaTrack:</p>' +
    '<p style="font-size:32px;font-weight:bold;letter-spacing:8px;margin:24px 0">{OTP}</p>' +
    '<p>The code expires in 5 minutes and can only be used once.</p>' +
    '<p style="color:#64748b;font-size:13px">If you did not request this code, you can ignore this email.</p>' +
    "</div>";

  const clientId = $os.getenv("GOOGLE_CLIENT_ID") || "";
  const clientSecret = $os.getenv("GOOGLE_CLIENT_SECRET") || "";
  const hasGoogle =
    clientId !== "" &&
    clientId !== "GOOGLE_CLIENT_ID" &&
    clientSecret !== "" &&
    clientSecret !== "GOOGLE_CLIENT_SECRET";

  const providers = (collection.oauth2.providers || []).filter(
    (provider) => provider.name !== "google"
  );

  if (hasGoogle) {
    providers.push({
      name: "google",
      clientId: clientId,
      clientSecret: clientSecret,
      authURL: "",
      tokenURL: "",
      userInfoURL: "",
      displayName: "Google",
      pkce: null,
    });
  }

  collection.oauth2.providers = providers;
  collection.oauth2.enabled = providers.length > 0;
  app.save(collection);
}, (app) => {
  // Settings are environment-specific; leave them in place on rollback.
});
