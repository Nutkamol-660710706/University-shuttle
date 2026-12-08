import { createInterface } from "node:readline/promises";
import bcrypt from "bcryptjs";
import { pool } from "./pool.js";
import { readHiddenPassword } from "./terminalInput.js";
import {
  validateDriverPassword,
  validateDriverUsername,
} from "../services/driverValidation.js";

async function setupAdmin() {
  const prompt = createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  let usernameInput;
  try {
    usernameInput = await prompt.question("Admin username: ");
  } finally {
    prompt.close();
  }

  const username = validateDriverUsername(usernameInput);
  const password = await readHiddenPassword("New password (input hidden): ");
  const confirmation = await readHiddenPassword(
    "Confirm password (input hidden): ",
  );
  validateDriverPassword(password, confirmation);

  const passwordHash = await bcrypt.hash(password, 12);
  await pool.query(
    `INSERT INTO admins (username, password_hash)
     VALUES ($1, $2)
     ON CONFLICT (lower(username)) DO UPDATE SET
       password_hash = EXCLUDED.password_hash,
       auth_version = admins.auth_version + 1,
       updated_at = now()`,
    [username, passwordHash],
  );
  process.stdout.write(
    `Admin account ${username} is ready. The password was saved as a bcrypt hash.\n`,
  );
}

try {
  await setupAdmin();
} catch (error) {
  console.error("Admin account setup failed:", error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
