import { defineConfig } from "@neon/config/v1";

export default defineConfig({
  // Managed Better Auth (users/sessions live in the neon_auth schema)
  auth: true,
  // Data API: the browser queries Postgres via @neon/neon-js; access is enforced by RLS (db/rls.sql)
  dataApi: true,
  // Object Storage: receipts are private; avatars, posters and publications are public
  buckets: {
    receipts: {},
    media: { access: "public_read" },
  },
  // Accepts uploads from the browser (src/lib/storage.ts)
  functions: {
    upload: { name: "file uploads", source: "functions/upload.ts" },
    // Render's /neon-auth rewrite points here (render.yaml)
    authproxy: { name: "sign-in relay", source: "functions/authproxy.ts" },
  },
  // Branch policy: per-branch tuning
  branch: (branch) => {
    if (branch.isDefault) {
      // Default branch: no overrides, uses project defaults
      return {};
    }
    if (!branch.exists) {
      // New non-default branches: auto-expire
      // Run `neon checkout <name>` to create a new branch with these settings
      return { ttl: "7d" };
    }
    // Existing branch: no changes
    return {};
  },
});
