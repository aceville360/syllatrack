/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  // Demo data is opt-in. Production deployments must never seed a demo school.
  if ($os.getenv("SEED_DEMO_DATA") !== "true") return;
  const collection = app.findCollectionByNameOrId("st_school_settings");

  const record0 = new Record(collection);
    const record0_school_idLookup = app.findFirstRecordByFilter("st_schools", "name='Sankara Junior School'");
    if (!record0_school_idLookup) { throw new Error("Lookup failed for school_id: no record in 'st_schools' matching \"name='Sankara Junior School'\""); }
    record0.set("school_id", record0_school_idLookup.id);
    record0.set("class_structure", ["P4", "P5", "P6", "P7"]);
    record0.set("subjects", [{"name": "English Language", "code": "ENG"}, {"name": "Mathematics", "code": "MATH"}, {"name": "Science", "code": "SCI"}, {"name": "Social Studies", "code": "SS"}, {"name": "Physical Education", "code": "PE"}, {"name": "Art and Craft", "code": "ART"}, {"name": "Music", "code": "MUS"}, {"name": "Religious Education", "code": "RE"}]);
    record0.set("academic_year_start", "2024-01-15");
    record0.set("academic_year_end", "2024-11-30");
    record0.set("school_hours_start", "08:00");
    record0.set("school_hours_end", "16:00");
    record0.set("periods_per_day", 6);
    record0.set("period_duration_mins", 60);
    record0.set("break_times", [{"name": "Morning Break", "start_time": "10:00", "end_time": "10:30"}, {"name": "Lunch Break", "start_time": "12:30", "end_time": "13:30"}]);
    record0.set("school_days", ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]);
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