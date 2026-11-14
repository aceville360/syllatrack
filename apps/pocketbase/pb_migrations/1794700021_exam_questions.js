/// <reference path="../pb_data/types.d.ts" />
// Question-level exam mapping: each question points at a curriculum topic, and
// each learner's per-question score feeds topic mastery, heatmaps and alerts.
migrate((app) => {
  const questionCollection = new Collection({
    "createRule": "@request.auth.id != '' && @request.auth.school_id = school_id",
    "deleteRule": "@request.auth.id != '' && @request.auth.school_id = school_id",
    "fields": [
      { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text00000060001", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },
      { "hidden": false, "id": "text00000060002", "name": "school_id", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000060003", "name": "assessment_id", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000060004", "name": "question_no", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000060005", "name": "topic_id", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000060006", "name": "topic_name", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000060007", "name": "curriculum_key", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000060008", "name": "subtopic", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "number000006009", "name": "max_score", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "number", "max": null, "min": 0, "onlyInt": false },
      { "hidden": false, "id": "number000006010", "name": "order_index", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "number", "max": null, "min": 0, "onlyInt": false },
      { "hidden": false, "id": "autodate000060011", "name": "created", "onCreate": true, "onUpdate": false, "presentable": false, "system": false, "type": "autodate" },
      { "hidden": false, "id": "autodate000060012", "name": "updated", "onCreate": true, "onUpdate": true, "presentable": false, "system": false, "type": "autodate" }
    ],
    "id": "pbc_examquestions1",
    "indexes": [
      "CREATE INDEX `idx_st_exam_questions_assessment` ON `st_exam_questions` (`assessment_id`, `order_index`)"
    ],
    "listRule": "school_id = @request.auth.school_id",
    "name": "st_exam_questions",
    "system": false,
    "type": "base",
    "updateRule": "@request.auth.id != '' && @request.auth.school_id = school_id",
    "viewRule": "school_id = @request.auth.school_id"
  });
  app.save(questionCollection);

  const resultCollection = new Collection({
    "createRule": "@request.auth.id != '' && @request.auth.school_id = school_id",
    "deleteRule": "@request.auth.id != '' && @request.auth.school_id = school_id",
    "fields": [
      { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text00000070001", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },
      { "hidden": false, "id": "text00000070002", "name": "school_id", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000070003", "name": "assessment_id", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000070004", "name": "question_id", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "text00000070005", "name": "student_id", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "text", "autogeneratePattern": "", "max": 0, "min": 0, "pattern": "" },
      { "hidden": false, "id": "number000007006", "name": "score", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "number", "max": null, "min": 0, "onlyInt": false },
      { "hidden": false, "id": "autodate000070007", "name": "created", "onCreate": true, "onUpdate": false, "presentable": false, "system": false, "type": "autodate" },
      { "hidden": false, "id": "autodate000070008", "name": "updated", "onCreate": true, "onUpdate": true, "presentable": false, "system": false, "type": "autodate" }
    ],
    "id": "pbc_questionresults",
    "indexes": [
      "CREATE UNIQUE INDEX `idx_st_question_results_pair` ON `st_question_results` (`question_id`, `student_id`)",
      "CREATE INDEX `idx_st_question_results_assessment` ON `st_question_results` (`assessment_id`, `student_id`)"
    ],
    "listRule": "school_id = @request.auth.school_id",
    "name": "st_question_results",
    "system": false,
    "type": "base",
    "updateRule": "@request.auth.id != '' && @request.auth.school_id = school_id",
    "viewRule": "school_id = @request.auth.school_id"
  });
  app.save(resultCollection);

  // HODs should be able to manage assessments and question scores too.
  const assessments = app.findCollectionByNameOrId("st_assessments");
  assessments.updateRule = "(@request.auth.id = teacher_id || @request.auth.role = 'director' || @request.auth.role = 'hod') && @request.auth.school_id = school_id";
  assessments.deleteRule = "(@request.auth.id = teacher_id || @request.auth.role = 'director' || @request.auth.role = 'hod') && @request.auth.school_id = school_id";
  app.save(assessments);
}, (app) => {
  try { app.delete(app.findCollectionByNameOrId("st_question_results")); } catch {}
  try { app.delete(app.findCollectionByNameOrId("st_exam_questions")); } catch {}
});
