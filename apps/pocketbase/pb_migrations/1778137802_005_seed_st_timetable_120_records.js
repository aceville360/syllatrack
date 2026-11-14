/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  // Demo data is opt-in. Production deployments must never seed a demo school.
  if ($os.getenv("SEED_DEMO_DATA") !== "true") return;
  const collection = app.findCollectionByNameOrId("st_timetable");

  const record0 = new Record(collection);
    record0.set("class", "P4");
    record0.set("day_of_week", "Monday");
    record0.set("time_slot", "08:00-09:00");
    record0.set("periods_per_slot", 1);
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
    record1.set("class", "P4");
    record1.set("day_of_week", "Monday");
    record1.set("time_slot", "09:00-10:00");
    record1.set("periods_per_slot", 1);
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
    record2.set("class", "P4");
    record2.set("day_of_week", "Monday");
    record2.set("time_slot", "10:00-11:00");
    record2.set("periods_per_slot", 1);
  try {
    app.save(record2);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record3 = new Record(collection);
    record3.set("class", "P4");
    record3.set("day_of_week", "Monday");
    record3.set("time_slot", "11:00-12:00");
    record3.set("periods_per_slot", 1);
  try {
    app.save(record3);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record4 = new Record(collection);
    record4.set("class", "P4");
    record4.set("day_of_week", "Monday");
    record4.set("time_slot", "12:00-13:00");
    record4.set("periods_per_slot", 1);
  try {
    app.save(record4);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record5 = new Record(collection);
    record5.set("class", "P4");
    record5.set("day_of_week", "Monday");
    record5.set("time_slot", "13:00-14:00");
    record5.set("periods_per_slot", 1);
  try {
    app.save(record5);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record6 = new Record(collection);
    record6.set("class", "P4");
    record6.set("day_of_week", "Tuesday");
    record6.set("time_slot", "08:00-09:00");
    record6.set("periods_per_slot", 1);
  try {
    app.save(record6);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record7 = new Record(collection);
    record7.set("class", "P4");
    record7.set("day_of_week", "Tuesday");
    record7.set("time_slot", "09:00-10:00");
    record7.set("periods_per_slot", 1);
  try {
    app.save(record7);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record8 = new Record(collection);
    record8.set("class", "P4");
    record8.set("day_of_week", "Tuesday");
    record8.set("time_slot", "10:00-11:00");
    record8.set("periods_per_slot", 1);
  try {
    app.save(record8);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record9 = new Record(collection);
    record9.set("class", "P4");
    record9.set("day_of_week", "Tuesday");
    record9.set("time_slot", "11:00-12:00");
    record9.set("periods_per_slot", 1);
  try {
    app.save(record9);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record10 = new Record(collection);
    record10.set("class", "P4");
    record10.set("day_of_week", "Tuesday");
    record10.set("time_slot", "12:00-13:00");
    record10.set("periods_per_slot", 1);
  try {
    app.save(record10);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record11 = new Record(collection);
    record11.set("class", "P4");
    record11.set("day_of_week", "Tuesday");
    record11.set("time_slot", "13:00-14:00");
    record11.set("periods_per_slot", 1);
  try {
    app.save(record11);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record12 = new Record(collection);
    record12.set("class", "P4");
    record12.set("day_of_week", "Wednesday");
    record12.set("time_slot", "08:00-09:00");
    record12.set("periods_per_slot", 1);
  try {
    app.save(record12);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record13 = new Record(collection);
    record13.set("class", "P4");
    record13.set("day_of_week", "Wednesday");
    record13.set("time_slot", "09:00-10:00");
    record13.set("periods_per_slot", 1);
  try {
    app.save(record13);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record14 = new Record(collection);
    record14.set("class", "P4");
    record14.set("day_of_week", "Wednesday");
    record14.set("time_slot", "10:00-11:00");
    record14.set("periods_per_slot", 1);
  try {
    app.save(record14);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record15 = new Record(collection);
    record15.set("class", "P4");
    record15.set("day_of_week", "Wednesday");
    record15.set("time_slot", "11:00-12:00");
    record15.set("periods_per_slot", 1);
  try {
    app.save(record15);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record16 = new Record(collection);
    record16.set("class", "P4");
    record16.set("day_of_week", "Wednesday");
    record16.set("time_slot", "12:00-13:00");
    record16.set("periods_per_slot", 1);
  try {
    app.save(record16);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record17 = new Record(collection);
    record17.set("class", "P4");
    record17.set("day_of_week", "Wednesday");
    record17.set("time_slot", "13:00-14:00");
    record17.set("periods_per_slot", 1);
  try {
    app.save(record17);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record18 = new Record(collection);
    record18.set("class", "P4");
    record18.set("day_of_week", "Thursday");
    record18.set("time_slot", "08:00-09:00");
    record18.set("periods_per_slot", 1);
  try {
    app.save(record18);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record19 = new Record(collection);
    record19.set("class", "P4");
    record19.set("day_of_week", "Thursday");
    record19.set("time_slot", "09:00-10:00");
    record19.set("periods_per_slot", 1);
  try {
    app.save(record19);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record20 = new Record(collection);
    record20.set("class", "P4");
    record20.set("day_of_week", "Thursday");
    record20.set("time_slot", "10:00-11:00");
    record20.set("periods_per_slot", 1);
  try {
    app.save(record20);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record21 = new Record(collection);
    record21.set("class", "P4");
    record21.set("day_of_week", "Thursday");
    record21.set("time_slot", "11:00-12:00");
    record21.set("periods_per_slot", 1);
  try {
    app.save(record21);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record22 = new Record(collection);
    record22.set("class", "P4");
    record22.set("day_of_week", "Thursday");
    record22.set("time_slot", "12:00-13:00");
    record22.set("periods_per_slot", 1);
  try {
    app.save(record22);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record23 = new Record(collection);
    record23.set("class", "P4");
    record23.set("day_of_week", "Thursday");
    record23.set("time_slot", "13:00-14:00");
    record23.set("periods_per_slot", 1);
  try {
    app.save(record23);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record24 = new Record(collection);
    record24.set("class", "P4");
    record24.set("day_of_week", "Friday");
    record24.set("time_slot", "08:00-09:00");
    record24.set("periods_per_slot", 1);
  try {
    app.save(record24);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record25 = new Record(collection);
    record25.set("class", "P4");
    record25.set("day_of_week", "Friday");
    record25.set("time_slot", "09:00-10:00");
    record25.set("periods_per_slot", 1);
  try {
    app.save(record25);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record26 = new Record(collection);
    record26.set("class", "P4");
    record26.set("day_of_week", "Friday");
    record26.set("time_slot", "10:00-11:00");
    record26.set("periods_per_slot", 1);
  try {
    app.save(record26);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record27 = new Record(collection);
    record27.set("class", "P4");
    record27.set("day_of_week", "Friday");
    record27.set("time_slot", "11:00-12:00");
    record27.set("periods_per_slot", 1);
  try {
    app.save(record27);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record28 = new Record(collection);
    record28.set("class", "P4");
    record28.set("day_of_week", "Friday");
    record28.set("time_slot", "12:00-13:00");
    record28.set("periods_per_slot", 1);
  try {
    app.save(record28);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record29 = new Record(collection);
    record29.set("class", "P4");
    record29.set("day_of_week", "Friday");
    record29.set("time_slot", "13:00-14:00");
    record29.set("periods_per_slot", 1);
  try {
    app.save(record29);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record30 = new Record(collection);
    record30.set("class", "P5");
    record30.set("day_of_week", "Monday");
    record30.set("time_slot", "08:00-09:00");
    record30.set("periods_per_slot", 1);
  try {
    app.save(record30);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record31 = new Record(collection);
    record31.set("class", "P5");
    record31.set("day_of_week", "Monday");
    record31.set("time_slot", "09:00-10:00");
    record31.set("periods_per_slot", 1);
  try {
    app.save(record31);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record32 = new Record(collection);
    record32.set("class", "P5");
    record32.set("day_of_week", "Monday");
    record32.set("time_slot", "10:00-11:00");
    record32.set("periods_per_slot", 1);
  try {
    app.save(record32);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record33 = new Record(collection);
    record33.set("class", "P5");
    record33.set("day_of_week", "Monday");
    record33.set("time_slot", "11:00-12:00");
    record33.set("periods_per_slot", 1);
  try {
    app.save(record33);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record34 = new Record(collection);
    record34.set("class", "P5");
    record34.set("day_of_week", "Monday");
    record34.set("time_slot", "12:00-13:00");
    record34.set("periods_per_slot", 1);
  try {
    app.save(record34);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record35 = new Record(collection);
    record35.set("class", "P5");
    record35.set("day_of_week", "Monday");
    record35.set("time_slot", "13:00-14:00");
    record35.set("periods_per_slot", 1);
  try {
    app.save(record35);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record36 = new Record(collection);
    record36.set("class", "P5");
    record36.set("day_of_week", "Tuesday");
    record36.set("time_slot", "08:00-09:00");
    record36.set("periods_per_slot", 1);
  try {
    app.save(record36);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record37 = new Record(collection);
    record37.set("class", "P5");
    record37.set("day_of_week", "Tuesday");
    record37.set("time_slot", "09:00-10:00");
    record37.set("periods_per_slot", 1);
  try {
    app.save(record37);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record38 = new Record(collection);
    record38.set("class", "P5");
    record38.set("day_of_week", "Tuesday");
    record38.set("time_slot", "10:00-11:00");
    record38.set("periods_per_slot", 1);
  try {
    app.save(record38);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record39 = new Record(collection);
    record39.set("class", "P5");
    record39.set("day_of_week", "Tuesday");
    record39.set("time_slot", "11:00-12:00");
    record39.set("periods_per_slot", 1);
  try {
    app.save(record39);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record40 = new Record(collection);
    record40.set("class", "P5");
    record40.set("day_of_week", "Tuesday");
    record40.set("time_slot", "12:00-13:00");
    record40.set("periods_per_slot", 1);
  try {
    app.save(record40);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record41 = new Record(collection);
    record41.set("class", "P5");
    record41.set("day_of_week", "Tuesday");
    record41.set("time_slot", "13:00-14:00");
    record41.set("periods_per_slot", 1);
  try {
    app.save(record41);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record42 = new Record(collection);
    record42.set("class", "P5");
    record42.set("day_of_week", "Wednesday");
    record42.set("time_slot", "08:00-09:00");
    record42.set("periods_per_slot", 1);
  try {
    app.save(record42);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record43 = new Record(collection);
    record43.set("class", "P5");
    record43.set("day_of_week", "Wednesday");
    record43.set("time_slot", "09:00-10:00");
    record43.set("periods_per_slot", 1);
  try {
    app.save(record43);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record44 = new Record(collection);
    record44.set("class", "P5");
    record44.set("day_of_week", "Wednesday");
    record44.set("time_slot", "10:00-11:00");
    record44.set("periods_per_slot", 1);
  try {
    app.save(record44);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record45 = new Record(collection);
    record45.set("class", "P5");
    record45.set("day_of_week", "Wednesday");
    record45.set("time_slot", "11:00-12:00");
    record45.set("periods_per_slot", 1);
  try {
    app.save(record45);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record46 = new Record(collection);
    record46.set("class", "P5");
    record46.set("day_of_week", "Wednesday");
    record46.set("time_slot", "12:00-13:00");
    record46.set("periods_per_slot", 1);
  try {
    app.save(record46);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record47 = new Record(collection);
    record47.set("class", "P5");
    record47.set("day_of_week", "Wednesday");
    record47.set("time_slot", "13:00-14:00");
    record47.set("periods_per_slot", 1);
  try {
    app.save(record47);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record48 = new Record(collection);
    record48.set("class", "P5");
    record48.set("day_of_week", "Thursday");
    record48.set("time_slot", "08:00-09:00");
    record48.set("periods_per_slot", 1);
  try {
    app.save(record48);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record49 = new Record(collection);
    record49.set("class", "P5");
    record49.set("day_of_week", "Thursday");
    record49.set("time_slot", "09:00-10:00");
    record49.set("periods_per_slot", 1);
  try {
    app.save(record49);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record50 = new Record(collection);
    record50.set("class", "P5");
    record50.set("day_of_week", "Thursday");
    record50.set("time_slot", "10:00-11:00");
    record50.set("periods_per_slot", 1);
  try {
    app.save(record50);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record51 = new Record(collection);
    record51.set("class", "P5");
    record51.set("day_of_week", "Thursday");
    record51.set("time_slot", "11:00-12:00");
    record51.set("periods_per_slot", 1);
  try {
    app.save(record51);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record52 = new Record(collection);
    record52.set("class", "P5");
    record52.set("day_of_week", "Thursday");
    record52.set("time_slot", "12:00-13:00");
    record52.set("periods_per_slot", 1);
  try {
    app.save(record52);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record53 = new Record(collection);
    record53.set("class", "P5");
    record53.set("day_of_week", "Thursday");
    record53.set("time_slot", "13:00-14:00");
    record53.set("periods_per_slot", 1);
  try {
    app.save(record53);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record54 = new Record(collection);
    record54.set("class", "P5");
    record54.set("day_of_week", "Friday");
    record54.set("time_slot", "08:00-09:00");
    record54.set("periods_per_slot", 1);
  try {
    app.save(record54);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record55 = new Record(collection);
    record55.set("class", "P5");
    record55.set("day_of_week", "Friday");
    record55.set("time_slot", "09:00-10:00");
    record55.set("periods_per_slot", 1);
  try {
    app.save(record55);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record56 = new Record(collection);
    record56.set("class", "P5");
    record56.set("day_of_week", "Friday");
    record56.set("time_slot", "10:00-11:00");
    record56.set("periods_per_slot", 1);
  try {
    app.save(record56);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record57 = new Record(collection);
    record57.set("class", "P5");
    record57.set("day_of_week", "Friday");
    record57.set("time_slot", "11:00-12:00");
    record57.set("periods_per_slot", 1);
  try {
    app.save(record57);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record58 = new Record(collection);
    record58.set("class", "P5");
    record58.set("day_of_week", "Friday");
    record58.set("time_slot", "12:00-13:00");
    record58.set("periods_per_slot", 1);
  try {
    app.save(record58);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record59 = new Record(collection);
    record59.set("class", "P5");
    record59.set("day_of_week", "Friday");
    record59.set("time_slot", "13:00-14:00");
    record59.set("periods_per_slot", 1);
  try {
    app.save(record59);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record60 = new Record(collection);
    record60.set("class", "P6");
    record60.set("day_of_week", "Monday");
    record60.set("time_slot", "08:00-09:00");
    record60.set("periods_per_slot", 1);
  try {
    app.save(record60);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record61 = new Record(collection);
    record61.set("class", "P6");
    record61.set("day_of_week", "Monday");
    record61.set("time_slot", "09:00-10:00");
    record61.set("periods_per_slot", 1);
  try {
    app.save(record61);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record62 = new Record(collection);
    record62.set("class", "P6");
    record62.set("day_of_week", "Monday");
    record62.set("time_slot", "10:00-11:00");
    record62.set("periods_per_slot", 1);
  try {
    app.save(record62);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record63 = new Record(collection);
    record63.set("class", "P6");
    record63.set("day_of_week", "Monday");
    record63.set("time_slot", "11:00-12:00");
    record63.set("periods_per_slot", 1);
  try {
    app.save(record63);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record64 = new Record(collection);
    record64.set("class", "P6");
    record64.set("day_of_week", "Monday");
    record64.set("time_slot", "12:00-13:00");
    record64.set("periods_per_slot", 1);
  try {
    app.save(record64);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record65 = new Record(collection);
    record65.set("class", "P6");
    record65.set("day_of_week", "Monday");
    record65.set("time_slot", "13:00-14:00");
    record65.set("periods_per_slot", 1);
  try {
    app.save(record65);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record66 = new Record(collection);
    record66.set("class", "P6");
    record66.set("day_of_week", "Tuesday");
    record66.set("time_slot", "08:00-09:00");
    record66.set("periods_per_slot", 1);
  try {
    app.save(record66);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record67 = new Record(collection);
    record67.set("class", "P6");
    record67.set("day_of_week", "Tuesday");
    record67.set("time_slot", "09:00-10:00");
    record67.set("periods_per_slot", 1);
  try {
    app.save(record67);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record68 = new Record(collection);
    record68.set("class", "P6");
    record68.set("day_of_week", "Tuesday");
    record68.set("time_slot", "10:00-11:00");
    record68.set("periods_per_slot", 1);
  try {
    app.save(record68);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record69 = new Record(collection);
    record69.set("class", "P6");
    record69.set("day_of_week", "Tuesday");
    record69.set("time_slot", "11:00-12:00");
    record69.set("periods_per_slot", 1);
  try {
    app.save(record69);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record70 = new Record(collection);
    record70.set("class", "P6");
    record70.set("day_of_week", "Tuesday");
    record70.set("time_slot", "12:00-13:00");
    record70.set("periods_per_slot", 1);
  try {
    app.save(record70);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record71 = new Record(collection);
    record71.set("class", "P6");
    record71.set("day_of_week", "Tuesday");
    record71.set("time_slot", "13:00-14:00");
    record71.set("periods_per_slot", 1);
  try {
    app.save(record71);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record72 = new Record(collection);
    record72.set("class", "P6");
    record72.set("day_of_week", "Wednesday");
    record72.set("time_slot", "08:00-09:00");
    record72.set("periods_per_slot", 1);
  try {
    app.save(record72);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record73 = new Record(collection);
    record73.set("class", "P6");
    record73.set("day_of_week", "Wednesday");
    record73.set("time_slot", "09:00-10:00");
    record73.set("periods_per_slot", 1);
  try {
    app.save(record73);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record74 = new Record(collection);
    record74.set("class", "P6");
    record74.set("day_of_week", "Wednesday");
    record74.set("time_slot", "10:00-11:00");
    record74.set("periods_per_slot", 1);
  try {
    app.save(record74);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record75 = new Record(collection);
    record75.set("class", "P6");
    record75.set("day_of_week", "Wednesday");
    record75.set("time_slot", "11:00-12:00");
    record75.set("periods_per_slot", 1);
  try {
    app.save(record75);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record76 = new Record(collection);
    record76.set("class", "P6");
    record76.set("day_of_week", "Wednesday");
    record76.set("time_slot", "12:00-13:00");
    record76.set("periods_per_slot", 1);
  try {
    app.save(record76);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record77 = new Record(collection);
    record77.set("class", "P6");
    record77.set("day_of_week", "Wednesday");
    record77.set("time_slot", "13:00-14:00");
    record77.set("periods_per_slot", 1);
  try {
    app.save(record77);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record78 = new Record(collection);
    record78.set("class", "P6");
    record78.set("day_of_week", "Thursday");
    record78.set("time_slot", "08:00-09:00");
    record78.set("periods_per_slot", 1);
  try {
    app.save(record78);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record79 = new Record(collection);
    record79.set("class", "P6");
    record79.set("day_of_week", "Thursday");
    record79.set("time_slot", "09:00-10:00");
    record79.set("periods_per_slot", 1);
  try {
    app.save(record79);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record80 = new Record(collection);
    record80.set("class", "P6");
    record80.set("day_of_week", "Thursday");
    record80.set("time_slot", "10:00-11:00");
    record80.set("periods_per_slot", 1);
  try {
    app.save(record80);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record81 = new Record(collection);
    record81.set("class", "P6");
    record81.set("day_of_week", "Thursday");
    record81.set("time_slot", "11:00-12:00");
    record81.set("periods_per_slot", 1);
  try {
    app.save(record81);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record82 = new Record(collection);
    record82.set("class", "P6");
    record82.set("day_of_week", "Thursday");
    record82.set("time_slot", "12:00-13:00");
    record82.set("periods_per_slot", 1);
  try {
    app.save(record82);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record83 = new Record(collection);
    record83.set("class", "P6");
    record83.set("day_of_week", "Thursday");
    record83.set("time_slot", "13:00-14:00");
    record83.set("periods_per_slot", 1);
  try {
    app.save(record83);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record84 = new Record(collection);
    record84.set("class", "P6");
    record84.set("day_of_week", "Friday");
    record84.set("time_slot", "08:00-09:00");
    record84.set("periods_per_slot", 1);
  try {
    app.save(record84);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record85 = new Record(collection);
    record85.set("class", "P6");
    record85.set("day_of_week", "Friday");
    record85.set("time_slot", "09:00-10:00");
    record85.set("periods_per_slot", 1);
  try {
    app.save(record85);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record86 = new Record(collection);
    record86.set("class", "P6");
    record86.set("day_of_week", "Friday");
    record86.set("time_slot", "10:00-11:00");
    record86.set("periods_per_slot", 1);
  try {
    app.save(record86);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record87 = new Record(collection);
    record87.set("class", "P6");
    record87.set("day_of_week", "Friday");
    record87.set("time_slot", "11:00-12:00");
    record87.set("periods_per_slot", 1);
  try {
    app.save(record87);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record88 = new Record(collection);
    record88.set("class", "P6");
    record88.set("day_of_week", "Friday");
    record88.set("time_slot", "12:00-13:00");
    record88.set("periods_per_slot", 1);
  try {
    app.save(record88);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record89 = new Record(collection);
    record89.set("class", "P6");
    record89.set("day_of_week", "Friday");
    record89.set("time_slot", "13:00-14:00");
    record89.set("periods_per_slot", 1);
  try {
    app.save(record89);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record90 = new Record(collection);
    record90.set("class", "P7");
    record90.set("day_of_week", "Monday");
    record90.set("time_slot", "08:00-09:00");
    record90.set("periods_per_slot", 1);
  try {
    app.save(record90);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record91 = new Record(collection);
    record91.set("class", "P7");
    record91.set("day_of_week", "Monday");
    record91.set("time_slot", "09:00-10:00");
    record91.set("periods_per_slot", 1);
  try {
    app.save(record91);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record92 = new Record(collection);
    record92.set("class", "P7");
    record92.set("day_of_week", "Monday");
    record92.set("time_slot", "10:00-11:00");
    record92.set("periods_per_slot", 1);
  try {
    app.save(record92);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record93 = new Record(collection);
    record93.set("class", "P7");
    record93.set("day_of_week", "Monday");
    record93.set("time_slot", "11:00-12:00");
    record93.set("periods_per_slot", 1);
  try {
    app.save(record93);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record94 = new Record(collection);
    record94.set("class", "P7");
    record94.set("day_of_week", "Monday");
    record94.set("time_slot", "12:00-13:00");
    record94.set("periods_per_slot", 1);
  try {
    app.save(record94);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record95 = new Record(collection);
    record95.set("class", "P7");
    record95.set("day_of_week", "Monday");
    record95.set("time_slot", "13:00-14:00");
    record95.set("periods_per_slot", 1);
  try {
    app.save(record95);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record96 = new Record(collection);
    record96.set("class", "P7");
    record96.set("day_of_week", "Tuesday");
    record96.set("time_slot", "08:00-09:00");
    record96.set("periods_per_slot", 1);
  try {
    app.save(record96);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record97 = new Record(collection);
    record97.set("class", "P7");
    record97.set("day_of_week", "Tuesday");
    record97.set("time_slot", "09:00-10:00");
    record97.set("periods_per_slot", 1);
  try {
    app.save(record97);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record98 = new Record(collection);
    record98.set("class", "P7");
    record98.set("day_of_week", "Tuesday");
    record98.set("time_slot", "10:00-11:00");
    record98.set("periods_per_slot", 1);
  try {
    app.save(record98);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record99 = new Record(collection);
    record99.set("class", "P7");
    record99.set("day_of_week", "Tuesday");
    record99.set("time_slot", "11:00-12:00");
    record99.set("periods_per_slot", 1);
  try {
    app.save(record99);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record100 = new Record(collection);
    record100.set("class", "P7");
    record100.set("day_of_week", "Tuesday");
    record100.set("time_slot", "12:00-13:00");
    record100.set("periods_per_slot", 1);
  try {
    app.save(record100);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record101 = new Record(collection);
    record101.set("class", "P7");
    record101.set("day_of_week", "Tuesday");
    record101.set("time_slot", "13:00-14:00");
    record101.set("periods_per_slot", 1);
  try {
    app.save(record101);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record102 = new Record(collection);
    record102.set("class", "P7");
    record102.set("day_of_week", "Wednesday");
    record102.set("time_slot", "08:00-09:00");
    record102.set("periods_per_slot", 1);
  try {
    app.save(record102);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record103 = new Record(collection);
    record103.set("class", "P7");
    record103.set("day_of_week", "Wednesday");
    record103.set("time_slot", "09:00-10:00");
    record103.set("periods_per_slot", 1);
  try {
    app.save(record103);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record104 = new Record(collection);
    record104.set("class", "P7");
    record104.set("day_of_week", "Wednesday");
    record104.set("time_slot", "10:00-11:00");
    record104.set("periods_per_slot", 1);
  try {
    app.save(record104);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record105 = new Record(collection);
    record105.set("class", "P7");
    record105.set("day_of_week", "Wednesday");
    record105.set("time_slot", "11:00-12:00");
    record105.set("periods_per_slot", 1);
  try {
    app.save(record105);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record106 = new Record(collection);
    record106.set("class", "P7");
    record106.set("day_of_week", "Wednesday");
    record106.set("time_slot", "12:00-13:00");
    record106.set("periods_per_slot", 1);
  try {
    app.save(record106);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record107 = new Record(collection);
    record107.set("class", "P7");
    record107.set("day_of_week", "Wednesday");
    record107.set("time_slot", "13:00-14:00");
    record107.set("periods_per_slot", 1);
  try {
    app.save(record107);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record108 = new Record(collection);
    record108.set("class", "P7");
    record108.set("day_of_week", "Thursday");
    record108.set("time_slot", "08:00-09:00");
    record108.set("periods_per_slot", 1);
  try {
    app.save(record108);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record109 = new Record(collection);
    record109.set("class", "P7");
    record109.set("day_of_week", "Thursday");
    record109.set("time_slot", "09:00-10:00");
    record109.set("periods_per_slot", 1);
  try {
    app.save(record109);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record110 = new Record(collection);
    record110.set("class", "P7");
    record110.set("day_of_week", "Thursday");
    record110.set("time_slot", "10:00-11:00");
    record110.set("periods_per_slot", 1);
  try {
    app.save(record110);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record111 = new Record(collection);
    record111.set("class", "P7");
    record111.set("day_of_week", "Thursday");
    record111.set("time_slot", "11:00-12:00");
    record111.set("periods_per_slot", 1);
  try {
    app.save(record111);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record112 = new Record(collection);
    record112.set("class", "P7");
    record112.set("day_of_week", "Thursday");
    record112.set("time_slot", "12:00-13:00");
    record112.set("periods_per_slot", 1);
  try {
    app.save(record112);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record113 = new Record(collection);
    record113.set("class", "P7");
    record113.set("day_of_week", "Thursday");
    record113.set("time_slot", "13:00-14:00");
    record113.set("periods_per_slot", 1);
  try {
    app.save(record113);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record114 = new Record(collection);
    record114.set("class", "P7");
    record114.set("day_of_week", "Friday");
    record114.set("time_slot", "08:00-09:00");
    record114.set("periods_per_slot", 1);
  try {
    app.save(record114);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record115 = new Record(collection);
    record115.set("class", "P7");
    record115.set("day_of_week", "Friday");
    record115.set("time_slot", "09:00-10:00");
    record115.set("periods_per_slot", 1);
  try {
    app.save(record115);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record116 = new Record(collection);
    record116.set("class", "P7");
    record116.set("day_of_week", "Friday");
    record116.set("time_slot", "10:00-11:00");
    record116.set("periods_per_slot", 1);
  try {
    app.save(record116);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record117 = new Record(collection);
    record117.set("class", "P7");
    record117.set("day_of_week", "Friday");
    record117.set("time_slot", "11:00-12:00");
    record117.set("periods_per_slot", 1);
  try {
    app.save(record117);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record118 = new Record(collection);
    record118.set("class", "P7");
    record118.set("day_of_week", "Friday");
    record118.set("time_slot", "12:00-13:00");
    record118.set("periods_per_slot", 1);
  try {
    app.save(record118);
  } catch (e) {
    if (e.message.includes("Value must be unique")) {
      console.log("Record with unique value already exists, skipping");
    } else {
      throw e;
    }
  }

  const record119 = new Record(collection);
    record119.set("class", "P7");
    record119.set("day_of_week", "Friday");
    record119.set("time_slot", "13:00-14:00");
    record119.set("periods_per_slot", 1);
  try {
    app.save(record119);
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