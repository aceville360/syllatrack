/// <reference path="../pb_data/types.d.ts" />
// Repairs accounts created before the `active` column was persisted by the
// previous migration: they were marked verified but left inactive, which blocks
// login under the new auth rule.
migrate((app) => {
  let records = [];
  try {
    records = app.findRecordsByFilter("st_users", "id != ''");
  } catch (error) {
    if (!String(error.message || "").includes("no rows in result set")) throw error;
  }

  for (const record of records) {
    if (!record.getBool("active")) {
      record.set("active", true);
      app.save(record);
    }
  }
}, (app) => {
  // The flag is required for existing accounts; no rollback.
});
