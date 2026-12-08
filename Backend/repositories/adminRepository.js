import { pool } from "../db/pool.js";

export async function findAdminByUsername(username) {
  const { rows } = await pool.query(
    `SELECT id, username, password_hash, full_name AS "fullName", auth_version
     FROM admins
     WHERE lower(username) = lower($1)
     LIMIT 1`,
    [username],
  );
  return rows[0] ?? null;
}

export async function findAdminSessionById(id) {
  const { rows } = await pool.query(
    `SELECT id, username, full_name AS "fullName",
            auth_version AS "authVersion"
     FROM admins
     WHERE id = $1
     LIMIT 1`,
    [id],
  );
  return rows[0] ?? null;
}
