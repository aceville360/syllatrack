/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  // Demo data is opt-in. Production deployments must never seed a demo school.
  if ($os.getenv("SEED_DEMO_DATA") !== "true") return;
  const collection = app.findCollectionByNameOrId("st_schools");

  const record0 = new Record(collection);
    record0.set("name", "Sankara Junior School");
    record0.set("email", "sankara@school.ug");
    record0.set("country", "Uganda");
    const record0_created_byLookup = app.findFirstRecordByFilter("st_users", "role='director'");
    if (!record0_created_byLookup) { throw new Error("Lookup failed for created_by: no record in 'st_users' matching \"role='director'\""); }
    record0.set("created_by", record0_created_byLookup.id);
  try {
    app.save(record0);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }
}, (app) => {
  // Rollback: record IDs not known, manual cleanup needed
})