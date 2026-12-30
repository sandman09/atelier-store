/*
 * Grants or removes admin access, in two steps:
 *   npm run auth:role -- person@example.com   shows the account, changes nothing
 *   npm run auth:role -- <user-id> admin      changes its role and signs it out
 * Emails are not verified, so anyone can sign up with someone else's. Check
 * that the account shown is really that person's before using its id.
 */

import { loadEnvConfig } from "@next/env";
import { eq } from "drizzle-orm";
import { session, user } from "./schema";

const usage = `Usage:
  npm run auth:role -- <email>                  show the account and its id
  npm run auth:role -- <user-id> <user|admin>   change the role`;

async function main() {
  const [target, roleName, ...rest] = process.argv.slice(2);
  if (!target || rest.length > 0) throw new Error(usage);

  if (roleName === undefined) {
    if (!target.includes("@")) {
      throw new Error(`Add a role to change this account.\n${usage}`);
    }
    return showAccount(target);
  }

  if (target.includes("@")) {
    throw new Error(
      `Roles are changed by user id, because emails are not verified. Look up the id first.\n${usage}`,
    );
  }
  const role = user.role.enumValues.find((value) => value === roleName);
  if (!role) throw new Error(`"${roleName}" is not a role.\n${usage}`);
  return changeRole(target, role);
}

/** ./index reads DATABASE_URL on import, so load the env files first. */
async function getDb() {
  loadEnvConfig(process.cwd());
  return (await import("./index")).db;
}

async function showAccount(email: string) {
  const db = await getDb();
  const [account] = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
      role: user.role,
    })
    .from(user)
    // Better Auth stores emails in lowercase.
    .where(eq(user.email, email.toLowerCase()));
  if (!account) throw new Error(`No account uses ${email}.`);

  console.log(`Id:      ${account.id}
Name:    ${account.name}
Email:   ${account.email} (not verified)
Created: ${account.createdAt.toISOString()}
Role:    ${account.role}`);
}

async function changeRole(id: string, role: "user" | "admin") {
  const db = await getDb();
  const [[updated]] = await db.batch([
    db
      .update(user)
      .set({ role })
      .where(eq(user.id, id))
      .returning({ name: user.name, email: user.email }),
    db.delete(session).where(eq(session.userId, id)),
  ]);
  if (!updated) throw new Error(`No account has the id ${id}.`);

  console.log(
    `${updated.name} (${updated.email}) now has the role "${role}" and must sign in again.`,
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
