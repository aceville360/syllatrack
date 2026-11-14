/// <reference path="../pb_data/types.d.ts" />
// Tokenised parent/learner portal delivery for report cards. Publishing stores
// an immutable snapshot so a later score/comment edit cannot silently change a
// report a parent already received.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("st_report_cards");

  if (!collection.fields.getByName("portal_token")) {
    collection.fields.add(new TextField({ name: "portal_token" }));
  }
  if (!collection.fields.getByName("snapshot")) {
    collection.fields.add(new JSONField({ name: "snapshot", maxSize: 2000000 }));
  }
  if (!collection.fields.getByName("published_at")) {
    collection.fields.add(new DateField({ name: "published_at" }));
  }
  if (!collection.indexes.some((index) => index.includes("idx_st_report_cards_token"))) {
    collection.indexes.push(
      "CREATE UNIQUE INDEX `idx_st_report_cards_token` ON `st_report_cards` (`portal_token`) WHERE `portal_token` != ''"
    );
  }

  app.save(collection);
}, (app) => {
  try {
    const collection = app.findCollectionByNameOrId("st_report_cards");
    ["portal_token", "snapshot", "published_at"].forEach((name) => {
      collection.fields.removeByName(name);
    });
    collection.indexes = collection.indexes.filter(
      (index) => !index.includes("idx_st_report_cards_token")
    );
    app.save(collection);
  } catch {}
});
