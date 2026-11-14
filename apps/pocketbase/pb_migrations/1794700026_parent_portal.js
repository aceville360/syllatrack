/// <reference path="../pb_data/types.d.ts" />
// Phase A parent portal: parent accounts, approved child links and school
// announcements. Parents never get a school_id or staff-role access; the API
// mediates every child read.
migrate((app) => {
  const parents = new Collection({
    "type": "auth",
    "name": "st_parents",
    "createRule": null,
    "listRule": "id = @request.auth.id",
    "viewRule": "id = @request.auth.id",
    "updateRule": "id = @request.auth.id",
    "deleteRule": null,
    "authRule": "verified = true",
    "fields": [
      { "hidden": false, "id": "text00000100001", "name": "name", "presentable": true, "primaryKey": false, "required": true, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000100002", "name": "phone", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "bool00000100003", "name": "notify_email", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "bool" },
      { "hidden": false, "id": "bool00000100004", "name": "notify_in_app", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "bool" }
    ],
    "verificationTemplate": {
      "subject": "Verify your SyllaTrack parent account",
      "body": "<div style=\"font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;color:#0f172a\"><h2 style=\"margin:0 0 16px\">Verify your parent account</h2><p>Hello,</p><p>Confirm your email to access your child's SyllaTrack parent portal.</p><p style=\"margin:24px 0\"><a href=\"{APP_URL}/parent/verify?token={TOKEN}\" style=\"background:#2563eb;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;display:inline-block\">Verify email</a></p><p style=\"color:#64748b;font-size:13px\">If the button does not work, copy {APP_URL}/parent/verify?token={TOKEN} into your browser.</p></div>"
    },
    "resetPasswordTemplate": {
      "subject": "Reset your SyllaTrack parent password",
      "body": "<div style=\"font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;color:#0f172a\"><h2 style=\"margin:0 0 16px\">Reset your password</h2><p>Hello,</p><p>Use the link below to set a new password for your SyllaTrack parent account.</p><p style=\"margin:24px 0\"><a href=\"{APP_URL}/parent/reset-password?token={TOKEN}\" style=\"background:#2563eb;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;display:inline-block\">Choose a password</a></p><p style=\"color:#64748b;font-size:13px\">This link expires in one hour.</p></div>"
    }
  });

  try {
    app.save(parents);
  } catch (e) {
    if (!e.message.includes("Collection name must be unique")) throw e;
  }

  const links = new Collection({
    "createRule": "parent_id = @request.auth.id",
    "deleteRule": "@request.auth.role = 'director' && @request.auth.school_id = school_id",
    "fields": [
      { "hidden": false, "id": "text00000110001", "name": "parent_id", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000110002", "name": "student_id", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000110003", "name": "school_id", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000110004", "name": "relationship", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000110005", "name": "status", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000110006", "name": "note", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000110007", "name": "reviewed_by", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "date00000110008", "name": "reviewed_at", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "date", "max": "", "min": "" },
      { "hidden": false, "id": "autodate000110009", "name": "created", "onCreate": true, "onUpdate": false, "presentable": false, "system": false, "type": "autodate" },
      { "hidden": false, "id": "autodate000110010", "name": "updated", "onCreate": true, "onUpdate": true, "presentable": false, "system": false, "type": "autodate" }
    ],
    "id": "pbc_parentlinks01",
    "indexes": [
      "CREATE UNIQUE INDEX `idx_st_parent_links_pair` ON `st_parent_links` (`parent_id`, `student_id`)",
      "CREATE INDEX `idx_st_parent_links_school` ON `st_parent_links` (`school_id`, `status`)"
    ],
    "listRule": "parent_id = @request.auth.id || @request.auth.school_id = school_id",
    "name": "st_parent_links",
    "system": false,
    "type": "base",
    "updateRule": "@request.auth.role = 'director' && @request.auth.school_id = school_id",
    "viewRule": "parent_id = @request.auth.id || @request.auth.school_id = school_id"
  });
  try {
    app.save(links);
  } catch (e) {
    if (!e.message.includes("Collection name must be unique")) throw e;
  }

  const announcements = new Collection({
    "createRule": "@request.auth.id != '' && (@request.auth.role = 'director' || @request.auth.role = 'hod') && @request.auth.school_id = school_id",
    "deleteRule": "@request.auth.id != '' && (@request.auth.role = 'director' || @request.auth.role = 'hod') && @request.auth.school_id = school_id",
    "fields": [
      { "hidden": false, "id": "text00000120001", "name": "school_id", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000120002", "name": "title", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000120003", "name": "body", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000120004", "name": "audience", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000120005", "name": "class", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000120006", "name": "status", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "date00000120007", "name": "published_at", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "date", "max": "", "min": "" },
      { "hidden": false, "id": "text00000120008", "name": "created_by", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "autodate000120009", "name": "created", "onCreate": true, "onUpdate": false, "presentable": false, "system": false, "type": "autodate" },
      { "hidden": false, "id": "autodate000120010", "name": "updated", "onCreate": true, "onUpdate": true, "presentable": false, "system": false, "type": "autodate" }
    ],
    "id": "pbc_announcements1",
    "indexes": [
      "CREATE INDEX `idx_st_announcements_school` ON `st_announcements` (`school_id`, `status`, `published_at`)"
    ],
    "listRule": "school_id = @request.auth.school_id",
    "name": "st_announcements",
    "system": false,
    "type": "base",
    "updateRule": "@request.auth.id != '' && (@request.auth.role = 'director' || @request.auth.role = 'hod') && @request.auth.school_id = school_id",
    "viewRule": "school_id = @request.auth.school_id"
  });
  try {
    app.save(announcements);
  } catch (e) {
    if (!e.message.includes("Collection name must be unique")) throw e;
  }
}, (app) => {
  try { app.delete(app.findCollectionByNameOrId("st_announcements")); } catch {}
  try { app.delete(app.findCollectionByNameOrId("st_parent_links")); } catch {}
  try { app.delete(app.findCollectionByNameOrId("st_parents")); } catch {}
});
