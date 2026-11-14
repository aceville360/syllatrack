/// <reference path="../pb_data/types.d.ts" />

// Delivers parent notifications. Email is limited to announcements here; the
// report-card delivery hook owns report-card email and its private link. SMS and
// WhatsApp use Twilio when configured, and otherwise record "skipped" so the
// notification is never lost.
onRecordAfterCreateSuccess((e) => {
    const notification = e.record;
    const type = notification.getString("type");
    const parentId = notification.getString("parent_id");

    let parent;
    try {
        parent = $app.findRecordById("st_parents", parentId);
    } catch (err) {
        e.next();
        return;
    }

    const escape = (value) =>
        String(value || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");

    const base64 = (value) => {
        const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
        let result = "";
        let i = 0;
        const input = String(value || "");
        while (i < input.length) {
            const a = input.charCodeAt(i++);
            const b = i < input.length ? input.charCodeAt(i++) : NaN;
            const c = i < input.length ? input.charCodeAt(i++) : NaN;
            const triplet = (a << 16) | ((isNaN(b) ? 0 : b) << 8) | (isNaN(c) ? 0 : c);
            result += chars[(triplet >> 18) & 63];
            result += chars[(triplet >> 12) & 63];
            result += isNaN(b) ? "=" : chars[(triplet >> 6) & 63];
            result += isNaN(c) ? "=" : chars[triplet & 63];
        }
        return result;
    };

    const normalizePhone = (value) => {
        let phone = String(value || "").replace(/[^\d+]/g, "");
        if (!phone) return "";
        if (phone.startsWith("00")) phone = "+" + phone.slice(2);
        if (phone.startsWith("0")) phone = "+256" + phone.slice(1);
        if (!phone.startsWith("+")) phone = "+" + phone;
        return phone;
    };

    const meta = $app.settings().meta;
    const appURL = (meta.appURL || "").replace(/\/$/, "");
    const portalLink = `${appURL}${notification.getString("link") || "/parent"}`;
    const title = notification.getString("title");
    const body = notification.getString("body");
    const text = `${title}${body ? `\n${body}` : ""}\n${portalLink}`;

    // Email: announcements only. Report-card email is sent by the delivery hook.
    if (type === "announcement") {
        if (!parent.getBool("notify_email")) {
            notification.set("email_status", "skipped");
            $app.save(notification);
        } else {
            try {
                const message = new MailerMessage({
                    from: {
                        address: meta.senderAddress,
                        name: meta.senderName || "SyllaTrack",
                    },
                    to: [{ address: parent.getString("email") }],
                    subject: title,
                    html:
                        `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#0f172a">` +
                        `<h2 style="margin:0 0 12px">${escape(title)}</h2>` +
                        `<p style="white-space:pre-wrap">${escape(body)}</p>` +
                        `<p style="margin:24px 0"><a href="${escape(portalLink)}" style="background:#2563eb;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;display:inline-block">Open parent portal</a></p>` +
                        `<p style="color:#64748b;font-size:13px">This message was sent by your school through SyllaTrack.</p>` +
                        `</div>`,
                });
                $app.newMailClient().send(message);
                notification.set("email_status", "sent");
                notification.set("sent_at", new Date().toISOString());
                $app.save(notification);
            } catch (err) {
                $app.logger().error("Failed to email parent notification", "error", String(err));
                notification.set("email_status", "failed");
                notification.set("error", String(err));
                $app.save(notification);
            }
        }
    }

    const sendTwilio = (to, from, messageBody) => {
        const sid = $os.getenv("TWILIO_ACCOUNT_SID");
        const token = $os.getenv("TWILIO_AUTH_TOKEN");
        if (!sid || !token || !from || !to) {
            return { ok: false, skipped: true, error: "provider_not_configured" };
        }
        try {
            const response = $http.send({
                url: `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
                method: "POST",
                headers: {
                    Authorization: `Basic ${base64(`${sid}:${token}`)}`,
                    "Content-Type": "application/x-www-form-urlencoded",
                },
                body: `To=${encodeURIComponent(to)}&From=${encodeURIComponent(from)}&Body=${encodeURIComponent(messageBody)}`,
                timeout: 20,
            });
            if (response.statusCode >= 200 && response.statusCode < 300) {
                return { ok: true };
            }
            return {
                ok: false,
                error: `twilio_${response.statusCode}: ${String(response.body || "").slice(0, 300)}`,
            };
        } catch (err) {
            return { ok: false, error: String(err).slice(0, 300) };
        }
    };

    // SMS
    if (parent.getBool("notify_sms")) {
        const to = normalizePhone(parent.getString("phone"));
        const from = $os.getenv("TWILIO_SMS_FROM") || "";
        const result = sendTwilio(to, from, text.slice(0, 320));
        notification.set("sms_status", result.ok ? "sent" : result.skipped ? "skipped" : "failed");
        if (result.ok) notification.set("sms_sent_at", new Date().toISOString());
        if (result.error) notification.set("sms_error", result.error);
        $app.save(notification);
    }

    // WhatsApp (Twilio). The From value must be a WhatsApp-enabled sender.
    if (parent.getBool("notify_whatsapp")) {
        const to = normalizePhone(parent.getString("whatsapp_number") || parent.getString("phone"));
        const fromNumber = $os.getenv("TWILIO_WHATSAPP_FROM") || "";
        const from = fromNumber.startsWith("whatsapp:") ? fromNumber : `whatsapp:${fromNumber}`;
        const result = sendTwilio(
            to ? `whatsapp:${to}` : "",
            fromNumber ? from : "",
            text.slice(0, 900)
        );
        notification.set("whatsapp_status", result.ok ? "sent" : result.skipped ? "skipped" : "failed");
        if (result.ok) notification.set("whatsapp_sent_at", new Date().toISOString());
        if (result.error) notification.set("whatsapp_error", result.error);
        $app.save(notification);
    }

    e.next();
}, "st_parent_notifications")
