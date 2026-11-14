/// <reference path="../pb_data/types.d.ts" />
// SMS and WhatsApp channels for parent notifications.
migrate((app) => {
  const parents = app.findCollectionByNameOrId("st_parents");
  const parentFields = [
    new BoolField({ name: "notify_sms" }),
    new BoolField({ name: "notify_whatsapp" }),
    new TextField({ name: "whatsapp_number" }),
  ];
  for (const field of parentFields) {
    if (!parents.fields.getByName(field.name)) parents.fields.add(field);
  }
  app.save(parents);

  const notifications = app.findCollectionByNameOrId("st_parent_notifications");
  const notificationFields = [
    new TextField({ name: "sms_status" }),
    new DateField({ name: "sms_sent_at" }),
    new TextField({ name: "sms_error" }),
    new TextField({ name: "whatsapp_status" }),
    new DateField({ name: "whatsapp_sent_at" }),
    new TextField({ name: "whatsapp_error" }),
  ];
  for (const field of notificationFields) {
    if (!notifications.fields.getByName(field.name)) notifications.fields.add(field);
  }
  app.save(notifications);
}, (app) => {
  try {
    const parents = app.findCollectionByNameOrId("st_parents");
    for (const name of ["notify_sms", "notify_whatsapp", "whatsapp_number"]) {
      const field = parents.fields.getByName(name);
      if (field) parents.fields.removeById(field.id);
    }
    app.save(parents);
  } catch {}
  try {
    const notifications = app.findCollectionByNameOrId("st_parent_notifications");
    for (const name of ["sms_status", "sms_sent_at", "sms_error", "whatsapp_status", "whatsapp_sent_at", "whatsapp_error"]) {
      const field = notifications.fields.getByName(name);
      if (field) notifications.fields.removeById(field.id);
    }
    app.save(notifications);
  } catch {}
});
