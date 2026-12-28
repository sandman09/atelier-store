import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/db";
import * as schema from "@/db/schema";

const day = 60 * 60 * 24;

// Reads BETTER_AUTH_SECRET and BETTER_AUTH_URL from the environment.
// After changing tables or fields here, regenerate src/db/auth-schema.ts.
export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: { enabled: true },
  user: {
    additionalFields: {
      role: {
        type: ["user", "admin"],
        required: true,
        defaultValue: "user",
        // Never accepted from a request; see src/db/set-role.ts.
        input: false,
      },
    },
  },
  session: { expiresIn: 30 * day, updateAge: day },
  rateLimit: {
    // Shared by every server instance, unlike the default in-memory counts.
    storage: "database",
    // The header reads the session on every page load.
    customRules: { "/get-session": false },
  },
});
