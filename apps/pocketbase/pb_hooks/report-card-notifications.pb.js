/// <reference path="../pb_data/types.d.ts" />

function handleReportCard(e) {
    const notify = (card) => {
        if (!card || !card.getBool("published")) return;

        const cardId = card.id;
        const studentId = card.getString("student_id");
        const schoolId = card.getString("school_id");
        const term = card.getString("term");
        const year = card.getString("academic_year");
        const portalToken = card.getString("portal_token");

        let links = [];
        try {
            links = $app.findRecordsByFilter(
                "st_parent_links",
                `school_id = "${schoolId}" && student_id = "${studentId}" && status = "approved"`
            );
        } catch (err) {
            return;
        }

        let studentName = "Your child";
        try {
            studentName = $app.findRecordById("st_students", studentId).getString("name");
        } catch (err) {
            // Use the fallback name.
        }

        let schoolName = "Your school";
        try {
            schoolName = $app.findRecordById("st_schools", schoolId).getString("name");
        } catch (err) {
            // Use the fallback name.
        }

        for (const link of links) {
            const parentId = link.getString("parent_id");
            let parent;
            try {
                parent = $app.findRecordById("st_parents", parentId);
            } catch (err) {
                continue;
            }

            // 1. Portal inbox notification (idempotent).
            let existingNotifications = [];
            try {
                existingNotifications = $app.findRecordsByFilter(
                    "st_parent_notifications",
                    `parent_id = "${parentId}" && type = "report_card" && related_id = "${cardId}"`
                );
            } catch (err) {
                existingNotifications = [];
            }

            if (existingNotifications.length === 0) {
                const notification = new Record($app.findCollectionByNameOrId("st_parent_notifications"));
                notification.set("school_id", schoolId);
                notification.set("parent_id", parentId);
                notification.set("student_id", studentId);
                notification.set("type", "report_card");
                notification.set("title", "Report card published");
                notification.set("body", `${studentName}'s ${term}${year ? ` ${year}` : ""} report card is now available.`);
                notification.set("link", "/parent");
                notification.set("related_id", cardId);
                try {
                    $app.save(notification);
                } catch (err) {
                    $app.logger().error("Failed to create report-card notification", "error", String(err));
                }
            }

            // 2. Direct report-card email for registered parents. This creates
            // the same delivery row (and uses the same private link) as the
            // staff email action, so the existing delivery log stays accurate.
            if (!portalToken || !parent.getBool("notify_email")) continue;
            const parentEmail = parent.getString("email");
            if (!parentEmail) continue;

            const emailFilter = String(parentEmail).replace(/"/g, '\\"');
            let existingDeliveries = [];
            try {
                existingDeliveries = $app.findRecordsByFilter(
                    "st_portal_deliveries",
                    `report_card_id = "${cardId}" && recipient = "${emailFilter}"`
                );
            } catch (err) {
                existingDeliveries = [];
            }
            if (existingDeliveries.length > 0) continue;

            try {
                const meta = $app.settings().meta;
                const appURL = (meta.appURL || "").replace(/\/$/, "");
                const delivery = new Record($app.findCollectionByNameOrId("st_portal_deliveries"));
                delivery.set("school_id", schoolId);
                delivery.set("report_card_id", cardId);
                delivery.set("recipient", parentEmail);
                delivery.set("link", `${appURL}/portal/report-card/${portalToken}`);
                delivery.set("student_name", studentName);
                delivery.set("school_name", schoolName);
                delivery.set("term", `${term}${year ? ` ${year}` : ""}`);
                $app.save(delivery);
            } catch (err) {
                $app.logger().error("Failed to queue automatic report-card email", "error", String(err));
            }
        }
    };

    notify(e.record);
    e.next();
}

onRecordAfterCreateSuccess(handleReportCard, "st_report_cards")
onRecordAfterUpdateSuccess(handleReportCard, "st_report_cards")
