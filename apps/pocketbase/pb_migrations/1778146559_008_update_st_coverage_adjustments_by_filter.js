/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  // Demo data is opt-in. Production deployments must never seed a demo school.
  if ($os.getenv("SEED_DEMO_DATA") !== "true") return;
  let records;
  try {
    records = app.findRecordsByFilter("st_coverage_adjustments", "id != ''");
  } catch (e) {
    if (e.message.includes("no rows in result set")) {
      console.log("No records found, skipping");
      return;
    }
    throw e;
  }
  
  for (const record of records) {
    const record_school_idLookup = app.findFirstRecordByFilter("st_schools", "name='Sankara Junior School'");
    if (!record_school_idLookup) { throw new Error("Lookup failed for school_id: no record in 'st_schools' matching \"name='Sankara Junior School'\""); }
    record.set("school_id", record_school_idLookup.id);
    try {
      app.save(record);
    } catch (e) {
      if (e.message.includes("Value must be unique")) {
        console.log("Record with unique value already exists, skipping");
      } else {
        throw e;
      }
    }
  }
}, (app) => {
  // Rollback: original values not stored, manual restore needed
})