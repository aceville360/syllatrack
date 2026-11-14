/// <reference path="../pb_data/types.d.ts" />
// Curriculum topics need a little more structure than name + raw subtopics so the
// UI can show themes, planned periods and a stable order, and so imports stay
// idempotent (one topic per school/class/subject/term/name).
migrate((app) => {
  const collection = app.findCollectionByNameOrId("st_topics");

  const ensureField = (name, field) => {
    if (collection.fields.getByName(name)) return;
    collection.fields.add(field);
  };

  ensureField("theme", new TextField({ name: "theme" }));
  ensureField("periods", new NumberField({ name: "periods" }));
  ensureField("source", new TextField({ name: "source" }));
  ensureField("order_index", new NumberField({ name: "order_index" }));
  // Stable id of the syllabus topic this row was imported from, so lesson logs
  // and assessments created before an import still line up afterwards.
  ensureField("curriculum_key", new TextField({ name: "curriculum_key" }));

  const indexName = "idx_st_topics_school_curriculum";
  if (!collection.indexes.some((index) => index.includes(indexName))) {
    collection.indexes.push(
      `CREATE UNIQUE INDEX \`${indexName}\` ON \`st_topics\` (\`school_id\`, \`class\`, \`subject\`, \`term\`, \`topic_name\`)`
    );
  }

  return app.save(collection);
}, (app) => {
  try {
    const collection = app.findCollectionByNameOrId("st_topics");
    ["theme", "periods", "source", "order_index", "curriculum_key"].forEach((name) => {
      collection.fields.removeByName(name);
    });
    collection.indexes = collection.indexes.filter(
      (index) => !index.includes("idx_st_topics_school_curriculum")
    );
    return app.save(collection);
  } catch (e) {
    if (e.message.includes("no rows in result set")) {
      console.log("Collection not found, skipping revert");
      return;
    }
    throw e;
  }
});
