/// <reference path="../pb_data/types.d.ts" />
// Every role computes expected pace from the academic calendar (current term and
// week), so teachers and HODs must be able to read it. Writes stay director-only.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("st_academic_calendar");
  collection.listRule = "school_id = @request.auth.school_id";
  collection.viewRule = "school_id = @request.auth.school_id";
  return app.save(collection);
}, (app) => {
  try {
    const collection = app.findCollectionByNameOrId("st_academic_calendar");
    collection.listRule = "school_id = @request.auth.school_id && @request.auth.role = 'director'";
    collection.viewRule = "school_id = @request.auth.school_id && @request.auth.role = 'director'";
    return app.save(collection);
  } catch (e) {
    if (e.message.includes("no rows in result set")) {
      console.log("Collection not found, skipping revert");
      return;
    }
    throw e;
  }
});
