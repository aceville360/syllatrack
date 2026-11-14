/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const st_usersCollection = app.findCollectionByNameOrId("st_users");
  const collection = app.findCollectionByNameOrId("st_schools");

  const existing = collection.fields.getByName("created_by");
  if (existing) {
    if (existing.type === "relation") {
      return; // field already exists with correct type, skip
    }
    collection.fields.removeByName("created_by"); // exists with wrong type, remove first
  }

  collection.fields.add(new RelationField({
    name: "created_by",
    collectionId: st_usersCollection.id
  }));

  return app.save(collection);
}, (app) => {
  try {
    const collection = app.findCollectionByNameOrId("st_schools");
    collection.fields.removeByName("created_by");
    return app.save(collection);
  } catch (e) {
    if (e.message.includes("no rows in result set")) {
      console.log("Collection not found, skipping revert");
      return;
    }
    throw e;
  }
})