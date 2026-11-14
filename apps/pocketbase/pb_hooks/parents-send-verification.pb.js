/// <reference path="../pb_data/types.d.ts" />

// Parent self-registration creates the auth record through the API; send the
// verification link once, after the record commits.
onRecordAfterCreateSuccess((e) => {
    if (!e.record.getBool("verified")) {
        try {
            $mails.sendRecordVerification($app, e.record)
        } catch (err) {
            $app.logger().error("Failed to send parent verification email", "error", String(err))
        }
    }
    e.next()
}, "st_parents")
