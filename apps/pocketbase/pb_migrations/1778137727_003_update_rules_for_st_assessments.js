/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("st_assessments");
  collection.createRule = "@request.auth.id != \"\"";
  collection.updateRule = "@request.auth.id = teacher_id || @request.auth.role = \"director\"";
  return app.save(collection);
}, (app) => {
  try {
  const collection = app.findCollectionByNameOrId("st_assessments");
  collection.createRule = "@request.auth.id != \"\"";
  collection.updateRule = "@request.auth.id = teacher_id || @request.auth.role = \"director\"";
  return app.save(collection);
  } catch (e) {
    if (e.message.includes("no rows in result set")) {
      console.log("Collection not found, skipping revert");
      return;
    }
    throw e;
  }
})