/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("st_coverage_adjustments");
  collection.listRule = "school_id = @request.auth.school_id";
  collection.viewRule = "school_id = @request.auth.school_id";
  return app.save(collection);
}, (app) => {
  try {
  const collection = app.findCollectionByNameOrId("st_coverage_adjustments");
  collection.listRule = "school_id = @request.auth.school_id";
  collection.viewRule = "school_id = @request.auth.school_id";
  return app.save(collection);
  } catch (e) {
    if (e.message.includes("no rows in result set")) {
      console.log("Collection not found, skipping revert");
      return;
    }
    throw e;
  }
})