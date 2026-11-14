/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  // Demo data is opt-in. Production deployments must never seed a demo school.
  if ($os.getenv("SEED_DEMO_DATA") !== "true") return;
  const collection = app.findCollectionByNameOrId("st_academic_calendar");

  const record0 = new Record(collection);
    const record0_school_idLookup = app.findFirstRecordByFilter("st_schools", "name='Sankara Junior School'");
    if (!record0_school_idLookup) { throw new Error("Lookup failed for school_id: no record in 'st_schools' matching \"name='Sankara Junior School'\""); }
    record0.set("school_id", record0_school_idLookup.id);
    record0.set("term_number", 1);
    record0.set("term_name", "Term 1");
    record0.set("start_date", "2024-01-15");
    record0.set("end_date", "2024-03-29");
    record0.set("holidays", [{"name": "New Year", "start_date": "2024-01-01", "end_date": "2024-01-14"}]);
  try {
    app.save(record0);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record1 = new Record(collection);
    const record1_school_idLookup = app.findFirstRecordByFilter("st_schools", "name='Sankara Junior School'");
    if (!record1_school_idLookup) { throw new Error("Lookup failed for school_id: no record in 'st_schools' matching \"name='Sankara Junior School'\""); }
    record1.set("school_id", record1_school_idLookup.id);
    record1.set("term_number", 2);
    record1.set("term_name", "Term 2");
    record1.set("start_date", "2024-04-01");
    record1.set("end_date", "2024-06-28");
    record1.set("holidays", [{"name": "Easter", "start_date": "2024-03-30", "end_date": "2024-03-31"}]);
  try {
    app.save(record1);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record2 = new Record(collection);
    const record2_school_idLookup = app.findFirstRecordByFilter("st_schools", "name='Sankara Junior School'");
    if (!record2_school_idLookup) { throw new Error("Lookup failed for school_id: no record in 'st_schools' matching \"name='Sankara Junior School'\""); }
    record2.set("school_id", record2_school_idLookup.id);
    record2.set("term_number", 3);
    record2.set("term_name", "Term 3");
    record2.set("start_date", "2024-07-01");
    record2.set("end_date", "2024-11-30");
    record2.set("holidays", [{"name": "Mid-year Break", "start_date": "2024-06-29", "end_date": "2024-06-30"}]);
  try {
    app.save(record2);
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