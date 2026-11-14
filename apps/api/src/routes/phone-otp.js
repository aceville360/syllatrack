import { isIntegrationConfigured, respondNotConfigured } from "../utils/integrationConfig.js";

const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;
const TWILIO_VERIFY_SID = process.env.TWILIO_VERIFY_SID;

// In-memory store for phone -> otpId mapping (single sandbox instance).
// Production-grade persistence would use PocketBase, but OTP codes are
// short-lived (5 min) so an in-memory map is sufficient here.
const otpStore = new Map();

const generateOtpId = () =>
  "otp_" + Math.random().toString(36).slice(2) + Date.now().toString(36);

export const phoneOtpRouter = (router) => {
  // Request a one-time code to be sent by phone (SMS via Twilio Verify).
  router.post("/phone-otp/request", async (req, res) => {
    const { phone } = req.body || {};
    if (!phone) {
      return res.status(422).json({ error: "Phone number is required" });
    }

    if (
      !isIntegrationConfigured("TWILIO_ACCOUNT_SID") ||
      !isIntegrationConfigured("TWILIO_AUTH_TOKEN") ||
      !isIntegrationConfigured("TWILIO_VERIFY_SID")
    ) {
      return respondNotConfigured(res, {
        integration: "Twilio",
        envKeys: "TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_VERIFY_SID",
      });
    }

    const otpId = generateOtpId();
    otpStore.set(otpId, { phone, createdAt: Date.now() });

    try {
      const resp = await fetch(
        `https://verify.twilio.com/v2/Services/${TWILIO_VERIFY_SID}/Verifications`,
        {
          method: "POST",
          headers: {
            Authorization:
              "Basic " +
              Buffer.from(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`).toString(
                "base64",
              ),
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: new URLSearchParams({ To: phone, Channel: "sms" }),
        },
      );

      if (!resp.ok) {
        const text = await resp.text();
        throw new Error(
          `twilio verify start failed: ${resp.status} ${resp.statusText} ${text}`,
        );
      }

      res.json({ otpId, message: "Code sent" });
    } catch (err) {
      otpStore.delete(otpId);
      throw err;
    }
  });

  // Verify the phone one-time code. Returns ok=true when valid; the frontend
  // then signs in with the user's password-less flow is NOT supported here
  // (st_users is closed-signup), so phone OTP only authenticates existing
  // accounts matched by phone. We look up the user via PocketBase is not
  // available here without a phone field, so we return verified status and
  // let the frontend prompt for the account email to complete login.
  router.post("/phone-otp/verify", async (req, res) => {
    const { otpId, code, phone } = req.body || {};
    if (!otpId || !code || !phone) {
      return res
        .status(422)
        .json({ error: "otpId, code and phone are required" });
    }

    if (
      !isIntegrationConfigured("TWILIO_ACCOUNT_SID") ||
      !isIntegrationConfigured("TWILIO_AUTH_TOKEN") ||
      !isIntegrationConfigured("TWILIO_VERIFY_SID")
    ) {
      return respondNotConfigured(res, {
        integration: "Twilio",
        envKeys: "TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_VERIFY_SID",
      });
    }

    const entry = otpStore.get(otpId);
    if (!entry || entry.phone !== phone) {
      return res.status(400).json({ error: "Invalid or expired code session" });
    }
    if (Date.now() - entry.createdAt > 5 * 60 * 1000) {
      otpStore.delete(otpId);
      return res.status(400).json({ error: "Code expired" });
    }

    const resp = await fetch(
      `https://verify.twilio.com/v2/Services/${TWILIO_VERIFY_SID}/VerificationCheck`,
      {
        method: "POST",
        headers: {
          Authorization:
            "Basic " +
            Buffer.from(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`).toString(
              "base64",
            ),
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({ To: phone, Code: code }),
      },
    );

    if (!resp.ok) {
      const text = await resp.text();
      throw new Error(
        `twilio verify check failed: ${resp.status} ${resp.statusText} ${text}`,
      );
    }

    const data = await resp.json();
    if (data.status !== "approved") {
      return res.status(400).json({ error: "Invalid code", status: data.status });
    }

    otpStore.delete(otpId);
    res.json({ verified: true });
  });
};

export default phoneOtpRouter;
