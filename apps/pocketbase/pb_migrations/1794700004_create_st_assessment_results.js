/// <reference path="../pb_data/types.d.ts" />
// One score row per learner per assessment. The assessment record keeps the
// aggregate (avg/pass/fail) for older screens; this table is the source of truth
// once learner-level marks are entered.
migrate((app) => {
  const collection = new Collection({
    "createRule": "@request.auth.id != '' && @request.auth.school_id = school_id",
    "deleteRule": "@request.auth.id != '' && @request.auth.school_id = school_id",
    "fields": [
      {
        "autogeneratePattern": "[a-z0-9]{15}",
        "hidden": false,
        "id": "text00000010001",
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
        "id": "text00000010002",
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
        "id": "text00000010003",
        "name": "assessment_id",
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
        "id": "text00000010004",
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
        "id": "number000010005",
        "name": "score",
        "presentable": false,
        "primaryKey": false,
        "required": false,
        "system": false,
        "type": "number",
        "max": null,
        "min": 0,
        "onlyInt": false
      },
      {
        "hidden": false,
        "id": "text00000010006",
        "name": "remarks",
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
        "id": "autodate000010007",
        "name": "created",
        "onCreate": true,
        "onUpdate": false,
        "presentable": false,
        "system": false,
        "type": "autodate"
      },
      {
        "hidden": false,
        "id": "autodate000010008",
        "name": "updated",
        "onCreate": true,
        "onUpdate": true,
        "presentable": false,
        "system": false,
        "type": "autodate"
      }
    ],
    "id": "pbc_results00001",
    "indexes": [
      "CREATE UNIQUE INDEX `idx_st_assessment_results_pair` ON `st_assessment_results` (`assessment_id`, `student_id`)",
      "CREATE INDEX `idx_st_assessment_results_student` ON `st_assessment_results` (`school_id`, `student_id`)"
    ],
    "listRule": "school_id = @request.auth.school_id",
    "name": "st_assessment_results",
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
    const collection = app.findCollectionByNameOrId("st_assessment_results");
    return app.delete(collection);
  } catch (e) {
    if (e.message.includes("no rows in result set")) {
      console.log("Collection not found, skipping revert");
      return;
    }
    throw e;
  }
});
