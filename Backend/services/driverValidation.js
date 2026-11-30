export function validateDriverUsername(value) {
  const username = typeof value === "string" ? value.trim() : "";
  if (!/^[A-Za-z0-9_.-]{3,32}$/.test(username)) {
    throw new Error(
      "Username must be 3–32 characters and use only a-z, 0-9, period, hyphen, or underscore.",
    );
  }
  return username;
}

export function validateDriverFullName(value) {
  const fullName = typeof value === "string" ? value.trim() : "";
  if (!fullName || fullName.length > 100) {
    throw new Error("Full name must be between 1 and 100 characters.");
  }
  return fullName;
}

export function validateDriverPassword(password, confirmation) {
  if (typeof password !== "string" || password !== confirmation) {
    throw new Error("Passwords do not match.");
  }
  if (
    [...password].length < 12 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    throw new Error("Password must be at least 12 characters and no more than 72 bytes.");
  }
  return password;
}
