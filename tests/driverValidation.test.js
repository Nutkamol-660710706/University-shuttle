import assert from "node:assert/strict";
import test from "node:test";
import {
  validateDriverFullName,
  validateDriverPassword,
  validateDriverUsername,
} from "../Backend/services/driverValidation.js";

test("validates and trims driver usernames and names", () => {
  assert.equal(validateDriverUsername("  Driver-02 "), "Driver-02");
  assert.equal(validateDriverFullName(" คนขับทดสอบ "), "คนขับทดสอบ");
});

test("rejects invalid driver usernames and names", () => {
  assert.throws(() => validateDriverUsername("ab"));
  assert.throws(() => validateDriverUsername("driver name"));
  assert.throws(() => validateDriverFullName("  "));
  assert.throws(() => validateDriverFullName("x".repeat(101)));
});

test("validates matching driver passwords by character and byte limits", () => {
  assert.equal(
    validateDriverPassword("driver-password-12", "driver-password-12"),
    "driver-password-12",
  );
  assert.throws(() => validateDriverPassword("short", "short"));
  assert.throws(() => validateDriverPassword("long-enough-password", "different"));
  assert.throws(() => validateDriverPassword("é".repeat(37), "é".repeat(37)));
});
