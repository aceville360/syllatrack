/// <reference path="../pb_data/types.d.ts" />

migrate(
  (app) => {
    const collection = app.findCollectionByNameOrId("st_users");

    // --- Enable email OTP (one-time code sent by email) ---
    collection.otp.enabled = true;
    collection.otp.duration = 300; // 5 minutes
    collection.otp.length = 6;

    // --- Enable Google OAuth2 ---
    // Client id/secret are user-supplied secrets. Read from env if present
    // (set as Secrets GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET); otherwise
    // leave placeholders the owner must replace via the PocketBase dashboard.
    const clientId = $os.getenv("GOOGLE_CLIENT_ID") || "GOOGLE_CLIENT_ID";
    const clientSecret =
      $os.getenv("GOOGLE_CLIENT_SECRET") || "GOOGLE_CLIENT_SECRET";

    const googleProvider = {
      name: "google",
      clientId: clientId,
      clientSecret: clientSecret,
      authURL: "",
      tokenURL: "",
      userInfoURL: "",
      displayName: "Google",
      pkce: null,
    };

    collection.oauth2.providers = [
      ...collection.oauth2.providers.filter(
        (p) => p.name !== googleProvider.name,
      ),
      googleProvider,
    ];
    collection.oauth2.enabled = true;
    collection.oauth2.mappedFields = {
      id: "",
      name: "name",
      username: "",
      avatarURL: "avatar",
    };

    app.save(collection);
  },
  (app) => {
    try {
      const collection = app.findCollectionByNameOrId("st_users");
      collection.otp.enabled = false;
      collection.oauth2.providers = collection.oauth2.providers.filter(
        (p) => p.name !== "google",
      );
      if (collection.oauth2.providers.length === 0) {
        collection.oauth2.enabled = false;
      }
      app.save(collection);
    } catch (e) {
      if (e.message.includes("no rows in result set")) {
        console.log("Collection not found, skipping revert");
        return;
      }
      throw e;
    }
  },
);
