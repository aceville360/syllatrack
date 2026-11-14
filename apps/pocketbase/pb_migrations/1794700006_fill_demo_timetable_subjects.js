/// <reference path="../pb_data/types.d.ts" />
// The seed migration creates 120 blank timetable cells for the demo school.
// Give them a deterministic subject rotation so the timetable screen and the
// timetable-aware alerts have something meaningful to show on first login.
// Only fills blanks, only for the demo school.
migrate((app) => {
  // Demo data is opt-in. Production deployments must never seed a demo school.
  if ($os.getenv("SEED_DEMO_DATA") !== "true") return;
  let school;
  try {
    school = app.findFirstRecordByFilter("st_schools", "name = 'Sankara Junior School'");
  } catch {
    console.log("Demo school not found, skipping timetable fill");
    return;
  }

  const subjects = ["Science", "Mathematics", "English", "Social Studies"];
  const order = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

  let records;
  try {
    records = app.findRecordsByFilter("st_timetable", `school_id = "${school.id}"`);
  } catch {
    console.log("No timetable records, skipping");
    return;
  }

  // Group by class + day, sort by time slot, then rotate subjects.
  const groups = new Map();
  for (const record of records) {
    if (record.getString("subject")) continue;
    const key = `${record.getString("class")}::${record.getString("day_of_week")}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(record);
  }

  for (const [key, group] of groups) {
    const [classLevel, day] = key.split("::");
    const dayIndex = Math.max(order.indexOf(day), 0);
    const classOffset = classLevel.charCodeAt(classLevel.length - 1) % subjects.length;

    group
      .sort((a, b) => a.getString("time_slot").localeCompare(b.getString("time_slot")))
      .forEach((record, slotIndex) => {
        record.set("subject", subjects[(dayIndex + slotIndex + classOffset) % subjects.length]);
        app.save(record);
      });
  }
}, (app) => {
  // Data-only migration; leaving the filled subjects is the safe rollback.
});
