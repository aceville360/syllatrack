/// <reference path="../pb_data/types.d.ts" />

function handleAnnouncement(e) {
    const notify = (announcement) => {
        if (!announcement || announcement.getString("status") !== "published") return;

        const schoolId = announcement.getString("school_id");
        const audience = announcement.getString("audience") || "all";
        const classLevel = announcement.getString("class");
        const announcementId = announcement.id;

        let links = [];
        try {
            links = $app.findRecordsByFilter(
                "st_parent_links",
                `school_id = "${schoolId}" && status = "approved"`
            );
        } catch (err) {
            return;
        }

        const seen = new Set();
        for (const link of links) {
            const parentId = link.getString("parent_id");
            if (seen.has(parentId)) continue;

            const studentId = link.getString("student_id");
            if (audience === "class") {
                try {
                    const student = $app.findRecordById("st_students", studentId);
                    if (student.getString("class") !== classLevel) continue;
                } catch (err) {
                    continue;
                }
            }

            seen.add(parentId);

            let existing = [];
            try {
                existing = $app.findRecordsByFilter(
                    "st_parent_notifications",
                    `parent_id = "${parentId}" && type = "announcement" && related_id = "${announcementId}"`
                );
            } catch (err) {
                existing = [];
            }
            if (existing.length > 0) continue;

            const notification = new Record($app.findCollectionByNameOrId("st_parent_notifications"));
            notification.set("school_id", schoolId);
            notification.set("parent_id", parentId);
            notification.set("student_id", studentId);
            notification.set("type", "announcement");
            notification.set("title", announcement.getString("title"));
            notification.set("body", announcement.getString("body"));
            notification.set("link", "/parent");
            notification.set("related_id", announcementId);
            try {
                $app.save(notification);
            } catch (err) {
                $app.logger().error("Failed to create announcement notification", "error", String(err));
            }
        }
    };

    notify(e.record);
    e.next();
}

onRecordAfterCreateSuccess(handleAnnouncement, "st_announcements")
onRecordAfterUpdateSuccess(handleAnnouncement, "st_announcements")
