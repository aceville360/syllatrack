/// <reference path="../pb_data/types.d.ts" />
// Learner identity and enrollment lifecycle, inspired by EMIS's learner
// registration and promotion workflow. `status` stays the archive flag; the new
// `enrollment_status` describes where the learner is in the school lifecycle.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("st_students");

  const add = (field) => {
    if (!collection.fields.getByName(field.name)) collection.fields.add(field);
  };

  add(new TextField({ name: "lin" }));
  add(new SelectField({ name: "sex", maxSelect: 1, values: ["male", "female"] }));
  add(new DateField({ name: "date_of_birth" }));
  add(new DateField({ name: "admission_date" }));
  add(new SelectField({
    name: "enrollment_status",
    maxSelect: 1,
    values: ["active", "transferred", "graduated", "dropped"],
  }));
  add(new DateField({ name: "exit_date" }));
  add(new TextField({ name: "exit_reason" }));

  if (!collection.indexes.some((index) => index.includes("idx_st_students_enrollment"))) {
    collection.indexes.push(
      "CREATE INDEX `idx_st_students_enrollment` ON `st_students` (`school_id`, `class`, `enrollment_status`)"
    );
  }

  app.save(collection);

  let records = [];
  try {
    records = app.findRecordsByFilter("st_students", "id != ''");
  } catch (error) {
    if (!String(error.message || "").includes("no rows in result set")) throw error;
  }

  for (const record of records) {
    let changed = false;
    if (!record.getString("enrollment_status")) {
      record.set("enrollment_status", "active");
      changed = true;
    }
    if (!record.getString("admission_date") && record.getString("created")) {
      record.set("admission_date", record.getString("created").slice(0, 10) + " 00:00:00.000Z");
      changed = true;
    }
    if (changed) app.save(record);
  }
}, (app) => {
  try {
    const collection = app.findCollectionByNameOrId("st_students");
    ["lin", "sex", "date_of_birth", "admission_date", "enrollment_status", "exit_date", "exit_reason"].forEach((name) => {
      collection.fields.removeByName(name);
    });
    collection.indexes = collection.indexes.filter((index) => !index.includes("idx_st_students_enrollment"));
    app.save(collection);
  } catch (error) {
    if (!String(error.message || "").includes("no rows in result set")) throw error;
  }
});
