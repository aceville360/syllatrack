/// <reference path="../pb_data/types.d.ts" />
// Record when a director or parent accepted the legal terms.
migrate((app) => {
  for (const name of ["st_users", "st_parents"]) {
    const collection = app.findCollectionByNameOrId(name);
    if (!collection.fields.getByName("terms_accepted_at")) {
      collection.fields.add(new DateField({ name: "terms_accepted_at" }));
      app.save(collection);
    }
  }
}, (app) => {
  for (const name of ["st_users", "st_parents"]) {
    try {
      const collection = app.findCollectionByNameOrId(name);
      const field = collection.fields.getByName("terms_accepted_at");
      if (field) collection.fields.removeById(field.id);
      app.save(collection);
    } catch {}
  }
});
