/// <reference path="../pb_data/types.d.ts" />
// A real academic-year entity. Terms belong to a year, promotions reference it,
// and reports can name the year instead of carrying a loose string.
migrate((app) => {
  let collection;
  try {
    collection = app.findCollectionByNameOrId("st_academic_years");
  } catch {
    collection = new Collection({
      "createRule": "@request.auth.role = 'director' && @request.auth.school_id = school_id",
      "deleteRule": "@request.auth.role = 'director' && @request.auth.school_id = school_id",
      "fields": [
        { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text00000050001", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },
        { "hidden": false, "id": "text00000050002", "name": "school_id", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
        { "hidden": false, "id": "text00000050003", "name": "name", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
        { "hidden": false, "id": "date00000050004", "name": "start_date", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "date", "max": "", "min": "" },
        { "hidden": false, "id": "date00000050005", "name": "end_date", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "date", "max": "", "min": "" },
        { "hidden": false, "id": "bool00000050006", "name": "is_current", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "bool" },
        { "hidden": false, "id": "autodate000050007", "name": "created", "onCreate": true, "onUpdate": false, "presentable": false, "system": false, "type": "autodate" },
        { "hidden": false, "id": "autodate000050008", "name": "updated", "onCreate": true, "onUpdate": true, "presentable": false, "system": false, "type": "autodate" }
      ],
      "id": "pbc_academicyears01",
      "indexes": [
        "CREATE UNIQUE INDEX `idx_st_academic_years_current` ON `st_academic_years` (`school_id`) WHERE `is_current` = TRUE"
      ],
      "listRule": "school_id = @request.auth.school_id",
      "name": "st_academic_years",
      "system": false,
      "type": "base",
      "updateRule": "@request.auth.role = 'director' && @request.auth.school_id = school_id",
      "viewRule": "school_id = @request.auth.school_id"
    });
    app.save(collection);
  }

  const calendar = app.findCollectionByNameOrId("st_academic_calendar");
  if (!calendar.fields.getByName("academic_year_id")) {
    calendar.fields.add(new TextField({ name: "academic_year_id" }));
    app.save(calendar);
  }

  const promotions = app.findCollectionByNameOrId("st_promotions");
  if (!promotions.fields.getByName("academic_year_id")) {
    promotions.fields.add(new TextField({ name: "academic_year_id" }));
    app.save(promotions);
  }

  const threshold = app.findCollectionByNameOrId("st_school_settings");
  if (!threshold.fields.getByName("mastery_threshold")) {
    threshold.fields.add(new NumberField({ name: "mastery_threshold", min: 0, max: 100 }));
    app.save(threshold);
  }

  const year = new Date().getFullYear();
  let schools = [];
  try {
    schools = app.findRecordsByFilter("st_schools", "id != ''");
  } catch {
    return;
  }

  for (const school of schools) {
    let current;
    try {
      current = app.findFirstRecordByFilter(
        "st_academic_years",
        `school_id = "${school.id}" && is_current = true`
      );
    } catch {
      current = null;
    }

    if (!current) {
      current = new Record(collection);
      current.set("school_id", school.id);
      current.set("name", String(year));
      current.set("start_date", `${year}-01-01 00:00:00.000Z`);
      current.set("end_date", `${year}-12-31 00:00:00.000Z`);
      current.set("is_current", true);
      app.save(current);
    }

    let terms = [];
    try {
      terms = app.findRecordsByFilter("st_academic_calendar", `school_id = "${school.id}"`);
    } catch {
      terms = [];
    }
    for (const term of terms) {
      if (!term.getString("academic_year_id")) {
        term.set("academic_year_id", current.id);
        app.save(term);
      }
    }
  }
}, (app) => {
  try {
    const calendar = app.findCollectionByNameOrId("st_academic_calendar");
    calendar.fields.removeByName("academic_year_id");
    app.save(calendar);
  } catch {}
  try {
    const promotions = app.findCollectionByNameOrId("st_promotions");
    promotions.fields.removeByName("academic_year_id");
    app.save(promotions);
  } catch {}
  try {
    app.delete(app.findCollectionByNameOrId("st_academic_years"));
  } catch {}
});
