import bcrypt from "bcryptjs";
import { createInterface } from "node:readline/promises";
import { pool } from "./pool.js";
import { readHiddenPassword } from "./terminalInput.js";
import {
  validateDriverFullName,
  validateDriverPassword,
  validateDriverUsername,
} from "../services/driverValidation.js";

async function promptForDriver() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    throw new Error("Run npm run driver:create in an interactive terminal.");
  }

  const terminal = createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  try {
    const username = validateDriverUsername(
      await terminal.question("Username: "),
    );
    const fullName = validateDriverFullName(
      await terminal.question("Full name: "),
    );
    return { username, fullName };
  } finally {
    terminal.close();
  }
}

async function createDriver() {
  const { username, fullName } = await promptForDriver();
  const password = await readHiddenPassword("Password (input hidden): ");
  const confirmation = await readHiddenPassword(
    "Confirm password (input hidden): ",
  );
  validateDriverPassword(password, confirmation);

  const { rows: memberRows } = await pool.query(
    "SELECT id FROM users WHERE lower(username) = lower($1) LIMIT 1",
    [username],
  );
  if (memberRows.length > 0) {
    throw new Error("That username is already used by a member account.");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  try {
    await pool.query(
      `INSERT INTO drivers (username, password_hash, full_name)
       VALUES ($1, $2, $3)`,
      [username, passwordHash, fullName],
    );
  } catch (error) {
    if (error.code === "23505") {
      throw new Error("A driver account with that username already exists.");
    }
    throw error;
  }

  process.stdout.write(`Driver account ${username} created successfully.\n`);
}

try {
  await createDriver();
} catch (error) {
  console.error("Driver account creation failed:", error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
