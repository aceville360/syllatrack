/// <reference path="../pb_data/types.d.ts" />
// EMIS-inspired institution identity: the fields the ministry's school profile
// uses that are also useful for our own reports and exports.
migrate((app) => {
  const collection = app.findCollectionByNameOrId("st_schools");

  const add = (field) => {
    if (!collection.fields.getByName(field.name)) collection.fields.add(field);
  };

  add(new TextField({ name: "emis_number" }));
  add(new TextField({ name: "uneb_centre_number" }));
  add(new TextField({ name: "phone" }));
  add(new TextField({ name: "address" }));
  add(new SelectField({
    name: "ownership",
    maxSelect: 1,
    values: ["Government", "Government-aided", "Private", "Community"],
  }));
  add(new SelectField({
    name: "school_level",
    maxSelect: 1,
    values: ["Primary", "Secondary", "Combined"],
  }));
  add(new NumberField({ name: "gps_latitude" }));
  add(new NumberField({ name: "gps_longitude" }));
  add(new NumberField({ name: "founded_year" }));

  app.save(collection);
}, (app) => {
  try {
    const collection = app.findCollectionByNameOrId("st_schools");
    ["emis_number", "uneb_centre_number", "phone", "address", "ownership", "school_level", "gps_latitude", "gps_longitude", "founded_year"].forEach((name) => {
      collection.fields.removeByName(name);
    });
    app.save(collection);
  } catch (error) {
    if (!String(error.message || "").includes("no rows in result set")) throw error;
  }
});
