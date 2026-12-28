/*
 * Grants or removes admin access: npm run auth:role -- person@example.com admin
 * Emails are not verified, so check that the account belongs to that person.
 */

import { loadEnvConfig } from "@next/env";
import { eq } from "drizzle-orm";
import { user } from "./schema";

async function main() {
  const [email, roleName] = process.argv.slice(2);
  const role = user.role.enumValues.find((value) => value === roleName);
  if (!email || !role) {
    throw new Error("Usage: npm run auth:role -- <email> <user|admin>");
  }

  // ./index reads DATABASE_URL on import, so load the env files first.
  loadEnvConfig(process.cwd());
  const { db } = await import("./index");

  const [updated] = await db
    .update(user)
    .set({ role })
    // Better Auth stores emails in lowercase.
    .where(eq(user.email, email.toLowerCase()))
    .returning({ email: user.email });
  if (!updated) throw new Error(`No account uses ${email}.`);

  console.log(`${updated.email} now has the role "${role}".`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
