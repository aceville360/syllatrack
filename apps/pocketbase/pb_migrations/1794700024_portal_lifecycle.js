/// <reference path="../pb_data/types.d.ts" />
// Portal expiry/revocation, view tracking, delivery log and guardian email.
migrate((app) => {
  const cards = app.findCollectionByNameOrId("st_report_cards");
  const addCard = (field) => {
    if (!cards.fields.getByName(field.name)) cards.fields.add(field);
  };
  addCard(new DateField({ name: "portal_expires_at" }));
  addCard(new DateField({ name: "portal_last_viewed_at" }));
  addCard(new NumberField({ name: "portal_view_count", min: 0, onlyInt: true }));
  addCard(new TextField({ name: "portal_sent_to" }));
  addCard(new DateField({ name: "portal_sent_at" }));
  addCard(new DateField({ name: "revoked_at" }));
  app.save(cards);

  const students = app.findCollectionByNameOrId("st_students");
  if (!students.fields.getByName("guardian_email")) {
    students.fields.add(new TextField({ name: "guardian_email" }));
  }
  app.save(students);

  const deliveries = new Collection({
    "createRule": "@request.auth.id != '' && @request.auth.school_id = school_id",
    "deleteRule": "@request.auth.role = 'director' && @request.auth.school_id = school_id",
    "fields": [
      { "autogeneratePattern": "[a-z0-9]{15}", "hidden": false, "id": "text00000090001", "max": 15, "min": 15, "name": "id", "pattern": "^[a-z0-9]+$", "presentable": false, "primaryKey": true, "required": true, "system": true, "type": "text" },
      { "hidden": false, "id": "text00000090002", "name": "school_id", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "text" },
      { "hidden": false, "id": "text00000090003", "name": "report_card_id", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "text" },
      { "hidden": false, "id": "text00000090004", "name": "recipient", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "text" },
      { "hidden": false, "id": "text00000090005", "name": "link", "presentable": false, "primaryKey": false, "required": true, "system": false, "type": "text" },
      { "hidden": false, "id": "text00000090006", "name": "student_name", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text" },
      { "hidden": false, "id": "text00000090007", "name": "school_name", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text" },
      { "hidden": false, "id": "text00000090008", "name": "term", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text" },
      { "hidden": false, "id": "text00000090009", "name": "status", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text" },
      { "hidden": false, "id": "text00000090010", "name": "error", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "text" },
      { "hidden": false, "id": "date00000090011", "name": "sent_at", "presentable": false, "primaryKey": false, "required": false, "system": false, "type": "date" },
      { "hidden": false, "id": "autodate000090012", "name": "created", "onCreate": true, "onUpdate": false, "presentable": false, "system": false, "type": "autodate" },
      { "hidden": false, "id": "autodate000090013", "name": "updated", "onCreate": true, "onUpdate": true, "presentable": false, "system": false, "type": "autodate" }
    ],
    "id": "pbc_portaldeliver1",
    "indexes": [
      "CREATE INDEX `idx_st_portal_deliveries_school` ON `st_portal_deliveries` (`school_id`, `created`)"
    ],
    "listRule": "school_id = @request.auth.school_id",
    "name": "st_portal_deliveries",
    "system": false,
    "type": "base",
    "updateRule": "@request.auth.id != '' && @request.auth.school_id = school_id",
    "viewRule": "school_id = @request.auth.school_id"
  });

  try {
    app.save(deliveries);
  } catch (e) {
    if (!e.message.includes("Collection name must be unique")) throw e;
  }

  // Existing published cards get a 30-day expiry.
  let published = [];
  try {
    published = app.findRecordsByFilter("st_report_cards", "published = true");
  } catch {
    published = [];
  }
  for (const card of published) {
    if (!card.getString("portal_expires_at")) {
      const expiry = new Date();
      expiry.setDate(expiry.getDate() + 30);
      card.set("portal_expires_at", expiry.toISOString());
      app.save(card);
    }
  }
}, (app) => {
  try {
    app.delete(app.findCollectionByNameOrId("st_portal_deliveries"));
  } catch {}
  try {
    const cards = app.findCollectionByNameOrId("st_report_cards");
    ["portal_expires_at", "portal_last_viewed_at", "portal_view_count", "portal_sent_to", "portal_sent_at", "revoked_at"].forEach((name) => cards.fields.removeByName(name));
    app.save(cards);
  } catch {}
  try {
    const students = app.findCollectionByNameOrId("st_students");
    students.fields.removeByName("guardian_email");
    app.save(students);
  } catch {}
});
