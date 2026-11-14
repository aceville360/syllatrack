/// <reference path="../pb_data/types.d.ts" />
// A timetable slot now records who teaches it, which is what makes teacher
// workload and "my periods" views possible.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("st_timetable");
  if (!collection.fields.getByName("teacher_id")) {
    collection.fields.add(new TextField({ name: "teacher_id" }));
  }
  app.save(collection);
}, (app) => {
  try {
    const collection = app.findCollectionByNameOrId("st_timetable");
    collection.fields.removeByName("teacher_id");
    app.save(collection);
  } catch (error) {
    if (!String(error.message || "").includes("no rows in result set")) throw error;
  }
});
