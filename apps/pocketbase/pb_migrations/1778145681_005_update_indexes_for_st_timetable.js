/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("st_timetable");
  collection.indexes.push("CREATE INDEX idx_st_timetable_school_id ON st_timetable (school_id)");
  return app.save(collection);
}, (app) => {
  try {
  const collection = app.findCollectionByNameOrId("st_timetable");
  collection.indexes = collection.indexes.filter(idx => !idx.includes("idx_st_timetable_school_id"));
  return app.save(collection);
  } catch (e) {
    if (e.message.includes("no rows in result set")) {
      console.log("Collection not found, skipping revert");
      return;
    }
    throw e;
  }
})