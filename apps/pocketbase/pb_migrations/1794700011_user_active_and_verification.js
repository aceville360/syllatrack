/// <reference path="../pb_data/types.d.ts" />
// User lifecycle for onboarding:
// - `active` lets a director deactivate staff without deleting their history.
// - Existing accounts are marked verified/active so seeded logins keep working.
// - Login requires both flags; new school sign-ups start unverified and must use
//   the branded verification email before they can sign in.
// - Verification links land on the app's /verify-email page.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("st_users");

  if (!collection.fields.getByName("active")) {
    collection.fields.add(new BoolField({ name: "active" }));
    // Persist the schema before writing the flag, otherwise the column does not
    // exist yet and the updates below are dropped.
    app.save(collection);
  }

  let records = [];
  try {
    records = app.findRecordsByFilter("st_users", "id != ''");
  } catch (error) {
    if (!String(error.message || "").includes("no rows in result set")) throw error;
  }

  for (const record of records) {
    let changed = false;
    if (!record.getBool("active")) {
      record.set("active", true);
      changed = true;
    }
    if (!record.getBool("verified")) {
      record.set("verified", true);
      changed = true;
    }
    if (changed) app.save(record);
  }

  collection.authRule = "verified = true && active = true";
  collection.verificationTemplate.subject = "Verify your SyllaTrack email";
  collection.verificationTemplate.body =
    '<div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;color:#0f172a">' +
    '<h2 style="margin:0 0 16px">Confirm your email</h2>' +
    "<p>Hello,</p>" +
    "<p>Confirm this email address to finish setting up your SyllaTrack account.</p>" +
    '<p style="margin:24px 0">' +
    '<a href="{APP_URL}/verify-email?token={TOKEN}" ' +
    'style="background:#2563eb;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;display:inline-block">' +
    "Verify email</a>" +
    "</p>" +
    "<p>If you did not create this account, you can ignore this email.</p>" +
    '<p style="color:#64748b;font-size:13px">If the button does not work, copy this link into your browser:<br/>{APP_URL}/verify-email?token={TOKEN}</p>' +
    "</div>";

  app.save(collection);
}, (app) => {
  try {
    const collection = app.findCollectionByNameOrId("st_users");
    collection.authRule = "";
    collection.fields.removeByName("active");
    app.save(collection);
  } catch (error) {
    if (!String(error.message || "").includes("no rows in result set")) throw error;
  }
});
