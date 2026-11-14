/// <reference path="../pb_data/types.d.ts" />
// Assessment categories (homework is handled separately), category weights and
// the settings needed to produce a weighted term score.
migrate((app) => {
  const assessments = app.findCollectionByNameOrId("st_assessments");
  if (!assessments.fields.getByName("category")) {
    assessments.fields.add(new SelectField({
      name: "category",
      maxSelect: 1,
      values: ["class_assignment", "beginning_of_term", "mid_term", "end_of_term", "other"],
    }));
    app.save(assessments);
  }

  const settings = app.findCollectionByNameOrId("st_school_settings");
  if (!settings.fields.getByName("assessment_weights")) {
    settings.fields.add(new JSONField({ name: "assessment_weights", maxSize: 20000 }));
    app.save(settings);
  }

  let schools = [];
  try {
    schools = app.findRecordsByFilter("st_schools", "id != ''");
  } catch {
    return;
  }

  const defaults = {
    homework: 10,
    class_assignment: 20,
    beginning_of_term: 20,
    mid_term: 20,
    end_of_term: 30,
  };

  for (const school of schools) {
    let row;
    try {
      row = app.findFirstRecordByFilter(
        "st_school_settings",
        `school_id = "${school.id}"`
      );
    } catch {
      row = null;
    }
    if (row && !row.get("assessment_weights")) {
      row.set("assessment_weights", defaults);
      app.save(row);
    }
  }
}, (app) => {
  try {
    const assessments = app.findCollectionByNameOrId("st_assessments");
    assessments.fields.removeByName("category");
    app.save(assessments);
  } catch {}
  try {
    const settings = app.findCollectionByNameOrId("st_school_settings");
    settings.fields.removeByName("assessment_weights");
    app.save(settings);
  } catch {}
});
