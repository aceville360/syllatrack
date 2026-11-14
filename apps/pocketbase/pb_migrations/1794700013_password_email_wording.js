/// <reference path="../pb_data/types.d.ts" />
// The same email template is used for self-service resets and for staff
// invites, so the wording should cover both cases.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("st_users");
  collection.resetPasswordTemplate.subject = "Set your SyllaTrack password";
  collection.resetPasswordTemplate.body =
    '<div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;color:#0f172a">' +
    '<h2 style="margin:0 0 16px">Set your password</h2>' +
    "<p>Hello,</p>" +
    "<p>Use the link below to set or reset the password for your SyllaTrack account.</p>" +
    '<p style="margin:24px 0">' +
    '<a href="{APP_URL}/reset-password?token={TOKEN}" ' +
    'style="background:#2563eb;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;display:inline-block">' +
    "Choose a password</a>" +
    "</p>" +
    "<p>This link expires in one hour and can be used once. If you did not request it, you can ignore this email.</p>" +
    '<p style="color:#64748b;font-size:13px">If the button does not work, copy this link into your browser:<br/>{APP_URL}/reset-password?token={TOKEN}</p>' +
    "</div>";
  app.save(collection);
}, (app) => {
  // Wording-only change; keep the template on rollback.
});
