/// <reference path="../pb_data/types.d.ts" />
// Parent notification inbox. Kept separate from the existing staff
// st_notifications collection used by the staff Notification Center.
migrate((app) => {
  const collection = new Collection({
    "createRule": null,
    "deleteRule": "@request.auth.role = 'director' && @request.auth.school_id = school_id",
    "fields": [
      { "hidden": false, "id": "text00000130001", "name": "school_id", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000130002", "name": "parent_id", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000130003", "name": "student_id", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000130004", "name": "type", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000130005", "name": "title", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000130006", "name": "body", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000130007", "name": "link", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000130008", "name": "related_id", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "date00000130009", "name": "read_at", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "date", "max": "", "min": "" },
      { "hidden": false, "id": "text00000130010", "name": "email_status", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "date00000130011", "name": "sent_at", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "date", "max": "", "min": "" },
      { "hidden": false, "id": "text00000130012", "name": "error", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "autodate000130013", "name": "created", "onCreate": true, "onUpdate": false, "presentable": false, "system": false, "type": "autodate" },
      { "hidden": false, "id": "autodate000130014", "name": "updated", "onCreate": true, "onUpdate": true, "presentable": false, "system": false, "type": "autodate" }
    ],
    "id": "pbc_parentnotifs1",
    "indexes": [
      "CREATE UNIQUE INDEX `idx_st_parent_notifications_unique` ON `st_parent_notifications` (`parent_id`, `type`, `related_id`) WHERE `related_id` != ''",
      "CREATE INDEX `idx_st_parent_notifications_parent` ON `st_parent_notifications` (`parent_id`, `read_at`)"
    ],
    "listRule": "parent_id = @request.auth.id || school_id = @request.auth.school_id",
    "name": "st_parent_notifications",
    "system": false,
    "type": "base",
    "updateRule": "parent_id = @request.auth.id || school_id = @request.auth.school_id",
    "viewRule": "parent_id = @request.auth.id || school_id = @request.auth.school_id"
  });
  try {
    app.save(collection);
  } catch (e) {
    if (!e.message.includes("Collection name must be unique")) throw e;
  }
}, (app) => {
  try { app.delete(app.findCollectionByNameOrId("st_parent_notifications")); } catch {}
});
