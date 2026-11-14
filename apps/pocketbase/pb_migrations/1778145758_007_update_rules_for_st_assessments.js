/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("st_assessments");
  collection.listRule = "school_id = @request.auth.school_id";
  collection.viewRule = "school_id = @request.auth.school_id";
  collection.createRule = "@request.auth.id != '' && @request.auth.school_id = school_id";
  collection.updateRule = "(@request.auth.id = teacher_id || @request.auth.role = 'director') && @request.auth.school_id = school_id";
  collection.deleteRule = "(@request.auth.id = teacher_id || @request.auth.role = 'director') && @request.auth.school_id = school_id";
  return app.save(collection);
}, (app) => {
  try {
  const collection = app.findCollectionByNameOrId("st_assessments");
  collection.listRule = "@request.auth.role = \"director\"";
  collection.viewRule = "@request.auth.role = \"director\"";
  collection.createRule = "@request.auth.id != \"\"";
  collection.updateRule = "@request.auth.id = teacher_id || @request.auth.role = \"director\"";
  collection.deleteRule = "@request.auth.id = teacher_id || @request.auth.role = \"director\"";
  return app.save(collection);
  } catch (e) {
    if (e.message.includes("no rows in result set")) {
      console.log("Collection not found, skipping revert");
      return;
    }
    throw e;
  }
})