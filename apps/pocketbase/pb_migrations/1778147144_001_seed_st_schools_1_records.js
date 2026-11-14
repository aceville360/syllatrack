/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  // Demo data is opt-in. Production deployments must never seed a demo school.
  if ($os.getenv("SEED_DEMO_DATA") !== "true") return;
  const collection = app.findCollectionByNameOrId("st_schools");

  const record0 = new Record(collection);
    record0.set("name", "Sankara");
    record0.set("email", "admin@sankara.school");
    record0.set("primary_color", "#3b82f6");
    record0.set("secondary_color", "#1e40af");
    record0.set("motto", "Excellence in Education");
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