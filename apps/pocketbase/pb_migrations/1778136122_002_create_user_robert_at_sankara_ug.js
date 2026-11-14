/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  // Demo staff are disabled unless explicitly seeding a demo database.
  if ($os.getenv("SEED_DEMO_DATA") !== "true") return;
  // Demo staff keep known passwords only when explicitly seeding a demo;
  // otherwise the seed records get a random password and cannot be signed into.
  const demoSeeded = $os.getenv("SEED_DEMO_DATA") === "true";
  const collection = app.findCollectionByNameOrId("st_users");
  const record = new Record(collection);
  record.set("email", "robert@sankara.ug");
  record.setPassword(demoSeeded ? "robert1234" : $security.randomString(40));
  record.set("name", "Robert");
  record.set("role", "teacher");
  record.set("class", "P4");
  record.set("subject", "Social Studies");
  try {
    return app.save(record);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
      return;
    }
    throw e;
  }
}, (app) => {
  try {
    const record = app.findFirstRecordByData("st_users", "email", "robert@sankara.ug");
    app.delete(record);
  } catch (e) {
    if (e.message.includes("no rows in result set")) {
      console.log("Auth record not found, skipping rollback");
      return;
    }
    throw e;
  }
})