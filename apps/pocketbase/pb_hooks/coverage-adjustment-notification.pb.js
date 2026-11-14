/// <reference path="../pb_data/types.d.ts" />
onRecordAfterCreateSuccess((e) => {
  const topicId = e.record.get("topic_id");
  const teacherId = e.record.get("teacher_id");
  const oldCoverage = e.record.get("old_coverage");
  const newCoverage = e.record.get("new_coverage");
  
  // Find the teacher record to get the name
  let teacherName = "Unknown Teacher";
  try {
    const teacher = $app.findRecordById("st_users", teacherId);
    if (teacher) {
      teacherName = teacher.get("name") || "Unknown Teacher";
    }
  } catch (err) {
    console.log("Could not find teacher: " + err);
  }
  
  // Find the topic record to get the name
  let topicName = "Unknown Topic";
  try {
    const topic = $app.findRecordById("st_topics", topicId);
    if (topic) {
      topicName = topic.get("topic_name") || "Unknown Topic";
    }
  } catch (err) {
    console.log("Could not find topic: " + err);
  }
  
  // Find all directors to notify
  try {
    const directors = $app.findRecordsByFilter("st_users", "role = 'director'", {});
    
    for (let i = 0; i < directors.length; i++) {
      const director = directors[i];
      const directorId = director.id;
      
      // Create notification record
      const notification = new Record("st_notifications");
      notification.set("recipient_id", directorId);
      notification.set("type", "coverage_adjusted");
      notification.set("related_id", e.record.id);
      notification.set("message", teacherName + " adjusted coverage for " + topicName + " from " + oldCoverage + "% to " + newCoverage + "%");
      notification.set("read", false);
      
      $app.save(notification);
    }
  } catch (err) {
    console.log("Error creating notifications: " + err);
  }
  
  e.next();
}, "st_coverage_adjustments");