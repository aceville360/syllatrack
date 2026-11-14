/// <reference path="../pb_data/types.d.ts" />
// PocketBase treats a numeric 0 as "empty", so these required number fields
// rejected legitimate results where everyone passed (fail_count = 0) or nobody
// scored (avg_score = 0). They are still written by the app, just not required.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("st_assessments");
  ["avg_score", "pass_count", "fail_count"].forEach((name) => {
    const field = collection.fields.getByName(name);
    if (field) field.required = false;
  });
  return app.save(collection);
}, (app) => {
  try {
    const collection = app.findCollectionByNameOrId("st_assessments");
    ["avg_score", "pass_count", "fail_count"].forEach((name) => {
      const field = collection.fields.getByName(name);
      if (field) field.required = true;
    });
    return app.save(collection);
  } catch (e) {
    if (e.message.includes("no rows in result set")) {
      console.log("Collection not found, skipping revert");
      return;
    }
    throw e;
  }
});
