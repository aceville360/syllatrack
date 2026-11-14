/// <reference path="../pb_data/types.d.ts" />
// Demo data: assign the seeded timetable slots to the matching class+subject
// teacher (or the subject HOD / director when no class teacher exists). Only
// touches blank teacher_id values and only the demo school.
migrate((app) => {
  // Demo data is opt-in. Production deployments must never seed a demo school.
  if ($os.getenv("SEED_DEMO_DATA") !== "true") return;
  let school;
  try {
    school = app.findFirstRecordByFilter("st_schools", "name = 'Sankara Junior School'");
  } catch {
    return;
  }

  let timetable = [];
  try {
    timetable = app.findRecordsByFilter(
      "st_timetable",
      `school_id = "${school.id}" && (teacher_id = "" || teacher_id = null)`
    );
  } catch {
    return;
  }

  let users = [];
  try {
    users = app.findRecordsByFilter("st_users", `school_id = "${school.id}"`);
  } catch {
    return;
  }

  const director = users.find((user) => user.getString("role") === "director");
  let assigned = 0;

  for (const slot of timetable) {
    const className = slot.getString("class");
    const subject = slot.getString("subject");
    if (!subject) continue;

    const teacher =
      users.find(
        (user) =>
          user.getString("role") === "teacher" &&
          user.getString("class") === className &&
          user.getString("subject") === subject
      ) ||
      users.find(
        (user) =>
          user.getString("role") === "hod" && user.getString("subject") === subject
      ) ||
      director;

    if (!teacher) continue;
    slot.set("teacher_id", teacher.id);
    app.save(slot);
    assigned += 1;
  }

  console.log(`Assigned teachers to ${assigned} timetable slots`);
}, (app) => {
  // Demo data only; no rollback.
});
