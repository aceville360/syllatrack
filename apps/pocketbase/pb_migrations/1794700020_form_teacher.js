/// <reference path="../pb_data/types.d.ts" />
// Assign a form/class teacher to each class, separate from subject teaching.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("st_classes");
  if (!collection.fields.getByName("form_teacher_id")) {
    collection.fields.add(new TextField({ name: "form_teacher_id" }));
  }
  app.save(collection);
}, (app) => {
  try {
    const collection = app.findCollectionByNameOrId("st_classes");
    collection.fields.removeByName("form_teacher_id");
    app.save(collection);
  } catch {}
});
