/// <reference path="../pb_data/types.d.ts" />
// Termly report-card remarks/snapshots. Academic data itself stays in the
// existing assessment, attendance and mastery collections; this stores the
// human-authored part of the report card.
migrate((app) => {
  const collection = new Collection({
    "createRule": "@request.auth.id != '' && @request.auth.school_id = school_id",
    "deleteRule": "@request.auth.role = 'director' && @request.auth.school_id = school_id",
    "fields": [
      { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text00000080001", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },
      { "hidden": false, "id": "text00000080002", "name": "school_id", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000080003", "name": "student_id", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000080004", "name": "academic_year_id", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000080005", "name": "academic_year", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000080006", "name": "term", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000080007", "name": "class", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000080008", "name": "conduct", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000080009", "name": "teacher_comment", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000080010", "name": "head_comment", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "date00000080011", "name": "next_term_start", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "date", "max": "", "min": "" },
      { "hidden": false, "id": "bool00000080012", "name": "published", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "bool" },
      { "hidden": false, "id": "autodate000080013", "name": "created", "onCreate": true, "onUpdate": false, "presentable": false, "system": false, "type": "autodate" },
      { "hidden": false, "id": "autodate000080014", "name": "updated", "onCreate": true, "onUpdate": true, "presentable": false, "system": false, "type": "autodate" }
    ],
    "id": "pbc_reportcards01",
    "indexes": [
      "CREATE UNIQUE INDEX `idx_st_report_cards_pair` ON `st_report_cards` (`student_id`, `term`, `academic_year_id`)",
      "CREATE INDEX `idx_st_report_cards_school` ON `st_report_cards` (`school_id`, `term`)"
    ],
    "listRule": "school_id = @request.auth.school_id",
    "name": "st_report_cards",
    "system": false,
    "type": "base",
    "updateRule": "@request.auth.id != '' && @request.auth.school_id = school_id",
    "viewRule": "school_id = @request.auth.school_id"
  });

  try {
    return app.save(collection);
  } catch (e) {
    if (e.message.includes("Collection name must be unique")) {
      console.log("Collection already exists, skipping");
      return;
    }
    throw e;
  }
}, (app) => {
  try {
    return app.delete(app.findCollectionByNameOrId("st_report_cards"));
  } catch (e) {
    if (!String(e.message || "").includes("no rows in result set")) throw e;
  }
});
