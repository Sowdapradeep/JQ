/**
 * Grant or remove the admin role (the startup team). There is no way to do this inside the app.
 *
 *   npm run admin -- grant someone@example.com
 *   npm run admin -- revoke someone@example.com      (an id works too)
 */
import { setRoleByEmailOrId } from "@/core/admin";
import { getDb } from "@/server/db";

async function main() {
  const [command, who] = process.argv.slice(2);
  if (!["grant", "revoke"].includes(command) || !who) {
    console.error("Usage: npm run admin -- grant|revoke <email or user id>");
    process.exitCode = 1;
    return;
  }
  const person = await setRoleByEmailOrId(await getDb(), who, command === "grant" ? "admin" : "user");
  if (!person) {
    console.error(`No user with that email or id. They must sign in once first.`);
    process.exitCode = 1;
  } else console.log(`${person.name} is now ${command === "grant" ? "an admin" : "a regular user"}.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => process.exit());
