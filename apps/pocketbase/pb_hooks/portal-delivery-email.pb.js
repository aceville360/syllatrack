/// <reference path="../pb_data/types.d.ts" />

// Sends the private report-card link when a delivery row is created from the
// authenticated Report Cards page. The recipient/link are validated in the UI;
// this hook records success/failure without blocking the create.
onRecordAfterCreateSuccess((e) => {
    const record = e.record;
    const recipient = record.getString("recipient");
    const link = record.getString("link");
    if (!recipient || !link) {
        e.next();
        return;
    }

    // The report-card publication hook may already have emailed a registered
    // parent with the same private link. Do not send a second copy when staff
    // later use "Publish & email" or the manual email action.
    try {
        const emailFilter = String(recipient).replace(/"/g, '\\"');
        const existing = $app.findRecordsByFilter(
            "st_portal_deliveries",
            `report_card_id = "${record.getString("report_card_id")}" && recipient = "${emailFilter}" && status = "sent" && id != "${record.id}"`
        );
        if (existing.length > 0) {
            record.set("status", "skipped");
            record.set("error", "Already emailed to this recipient with the private report-card link.");
            $app.save(record);
            e.next();
            return;
        }
    } catch (err) {
        // If the duplicate check itself fails, continue with the send.
    }

    const escape = (value) =>
        String(value || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");

    const student = escape(record.getString("student_name") || "your child");
    const school = escape(record.getString("school_name") || "your school");
    const term = escape(record.getString("term") || "");

    try {
        const meta = $app.settings().meta;
        const message = new MailerMessage({
            from: {
                address: meta.senderAddress,
                name: meta.senderName || "SyllaTrack",
            },
            to: [{ address: recipient }],
            subject: `Report card for ${student}${term ? ` — ${term}` : ""}`,
            html:
                `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#0f172a">` +
                `<h2 style="margin:0 0 12px">${school} report card</h2>` +
                `<p>Hello,</p>` +
                `<p>The report card for <strong>${student}</strong>${term ? ` for ${term}` : ""} has been published.</p>` +
                `<p style="margin:24px 0">` +
                `<a href="${escape(link)}" style="background:#2563eb;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;display:inline-block">Open report card</a>` +
                `</p>` +
                `<p style="color:#64748b;font-size:13px">This link is private. Do not forward it beyond the learner's family.</p>` +
                `</div>`,
        });

        $app.newMailClient().send(message);
        record.set("status", "sent");
        record.set("sent_at", new Date().toISOString());
        $app.save(record);
    } catch (err) {
        $app.logger().error("Failed to send portal report-card email", "error", String(err));
        try {
            record.set("status", "failed");
            record.set("error", String(err));
            $app.save(record);
        } catch (saveErr) {
            $app.logger().error("Failed to record portal email failure", "error", String(saveErr));
        }
    }

    e.next();
}, "st_portal_deliveries")
