/// <reference path="../pb_data/types.d.ts" />
// Daily attendance register. One row per learner per school day; the class is
// stored on the row so reports can be built without joining students.
migrate((app) => {
  const collection = new Collection({
    "createRule": "@request.auth.id != '' && @request.auth.school_id = school_id",
    "deleteRule": "@request.auth.id != '' && @request.auth.school_id = school_id",
    "fields": [
      {
        "autogeneratePattern": "[a-z0-9]{15}",
        "hidden": false,
        "id": "text00000030001",
        "max": 15,
        "min": 15,
        "name": "id",
        "pattern": "^[a-z0-9]+$",
        "presentable": false,
        "primaryKey": true,
        "required": true,
        "system": true,
        "type": "text"
      },
      {
        "hidden": false,
        "id": "text00000030002",
        "name": "school_id",
        "presentable": false,
        "primaryKey": false,
        "required": true,
        "system": false,
        "type": "text",
        "autogeneratePattern": "",
        "max": 0,
        "min": 0,
        "pattern": ""
      },
      {
        "hidden": false,
        "id": "text00000030003",
        "name": "class",
        "presentable": false,
        "primaryKey": false,
        "required": true,
        "system": false,
        "type": "text",
        "autogeneratePattern": "",
        "max": 0,
        "min": 0,
        "pattern": ""
      },
      {
        "hidden": false,
        "id": "date00000030004",
        "name": "date",
        "presentable": false,
        "primaryKey": false,
        "required": true,
        "system": false,
        "type": "date",
        "max": "",
        "min": ""
      },
      {
        "hidden": false,
        "id": "text00000030005",
        "name": "student_id",
        "presentable": false,
        "primaryKey": false,
        "required": true,
        "system": false,
        "type": "text",
        "autogeneratePattern": "",
        "max": 0,
        "min": 0,
        "pattern": ""
      },
      {
        "hidden": false,
        "id": "select0000030006",
        "name": "status",
        "presentable": false,
        "primaryKey": false,
        "required": true,
        "system": false,
        "type": "select",
        "maxSelect": 1,
        "values": [
          "present",
          "late",
          "absent",
          "excused"
        ]
      },
      {
        "hidden": false,
        "id": "text00000030007",
        "name": "notes",
        "presentable": false,
        "primaryKey": false,
        "required": false,
        "system": false,
        "type": "text",
        "autogeneratePattern": "",
        "max": 0,
        "min": 0,
        "pattern": ""
      },
      {
        "hidden": false,
        "id": "text00000030008",
        "name": "recorded_by",
        "presentable": false,
        "primaryKey": false,
        "required": false,
        "system": false,
        "type": "text",
        "autogeneratePattern": "",
        "max": 0,
        "min": 0,
        "pattern": ""
      },
      {
        "hidden": false,
        "id": "autodate000030009",
        "name": "created",
        "onCreate": true,
        "onUpdate": false,
        "presentable": false,
        "system": false,
        "type": "autodate"
      },
      {
        "hidden": false,
        "id": "autodate000030010",
        "name": "updated",
        "onCreate": true,
        "onUpdate": true,
        "presentable": false,
        "system": false,
        "type": "autodate"
      }
    ],
    "id": "pbc_attendance01",
    "indexes": [
      "CREATE UNIQUE INDEX `idx_st_attendance_student_date` ON `st_attendance` (`student_id`, `date`)",
      "CREATE INDEX `idx_st_attendance_class_date` ON `st_attendance` (`school_id`, `class`, `date`)"
    ],
    "listRule": "school_id = @request.auth.school_id",
    "name": "st_attendance",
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
    const collection = app.findCollectionByNameOrId("st_attendance");
    return app.delete(collection);
  } catch (e) {
    if (e.message.includes("no rows in result set")) {
      console.log("Collection not found, skipping revert");
      return;
    }
    throw e;
  }
});
