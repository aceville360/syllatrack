/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("st_notifications");
  collection.listRule = "recipient_id = @request.auth.id && school_id = @request.auth.school_id";
  collection.viewRule = "recipient_id = @request.auth.id && school_id = @request.auth.school_id";
  collection.createRule = "@request.auth.id != '' && @request.auth.school_id = school_id";
  collection.updateRule = "recipient_id = @request.auth.id && school_id = @request.auth.school_id";
  collection.deleteRule = "recipient_id = @request.auth.id && school_id = @request.auth.school_id";
  return app.save(collection);
}, (app) => {
  try {
  const collection = app.findCollectionByNameOrId("st_notifications");
  collection.listRule = "recipient_id = @request.auth.id";
  collection.viewRule = "recipient_id = @request.auth.id";
  collection.createRule = "@request.auth.id != \"\"";
  collection.updateRule = "recipient_id = @request.auth.id";
  collection.deleteRule = "recipient_id = @request.auth.id";
  return app.save(collection);
  } catch (e) {
    if (e.message.includes("no rows in result set")) {
      console.log("Collection not found, skipping revert");
      return;
    }
    throw e;
  }
})