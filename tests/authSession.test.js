import assert from "node:assert/strict";
import test from "node:test";
import { jwtVerify } from "jose";
import { adminHandlers } from "../Backend/controllers/adminHandlers.js";
import { setAdminSessionCookie } from "../Backend/services/adminSession.js";
import { setSessionCookie } from "../Backend/services/authSession.js";
import { setDriverSessionCookie } from "../Backend/services/driverSession.js";

test("issues an HttpOnly session cookie with the current auth version", async () => {
  const previousSecret = process.env.AUTH_SECRET;
  const previousNodeEnv = process.env.NODE_ENV;
  process.env.AUTH_SECRET = "test-only-auth-secret-that-is-long-enough";
  process.env.NODE_ENV = "production";

  try {
    let cookie;
    await setSessionCookie(
      { setHeader: (_name, value) => { cookie = value; } },
      "42",
      3,
    );

    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /Secure/);
    const token = decodeURIComponent(cookie.match(/silpatram_session=([^;]+)/)[1]);
    const { payload } = await jwtVerify(
      token,
      new TextEncoder().encode(process.env.AUTH_SECRET),
    );
    assert.equal(payload.sub, "42");
    assert.equal(payload.av, 3);
  } finally {
    if (previousSecret === undefined) delete process.env.AUTH_SECRET;
    else process.env.AUTH_SECRET = previousSecret;
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousNodeEnv;
  }
});

test("issues an isolated HttpOnly driver session cookie", async () => {
  const previousSecret = process.env.AUTH_SECRET;
  const previousNodeEnv = process.env.NODE_ENV;
  process.env.AUTH_SECRET = "test-only-auth-secret-that-is-long-enough";
  process.env.NODE_ENV = "production";

  try {
    let cookie;
    await setDriverSessionCookie(
      { setHeader: (_name, value) => { cookie = value; } },
      "19",
      2,
    );

    assert.match(cookie, /silpatram_driver_session=/);
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /Secure/);
    const token = decodeURIComponent(
      cookie.match(/silpatram_driver_session=([^;]+)/)[1],
    );
    const { payload } = await jwtVerify(
      token,
      new TextEncoder().encode(process.env.AUTH_SECRET),
    );
    assert.equal(payload.sub, "19");
    assert.equal(payload.av, 2);
    assert.equal(payload.role, "driver");
  } finally {
    if (previousSecret === undefined) delete process.env.AUTH_SECRET;
    else process.env.AUTH_SECRET = previousSecret;
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousNodeEnv;
  }
});

test("issues an isolated HttpOnly admin session cookie", async () => {
  const previousSecret = process.env.AUTH_SECRET;
  const previousNodeEnv = process.env.NODE_ENV;
  process.env.AUTH_SECRET = "test-only-auth-secret-that-is-long-enough";
  process.env.NODE_ENV = "production";

  try {
    let cookie;
    await setAdminSessionCookie(
      { setHeader: (_name, value) => { cookie = value; } },
      "24",
      5,
    );

    assert.match(cookie, /silpatram_admin_session=/);
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /Secure/);
    const token = decodeURIComponent(
      cookie.match(/silpatram_admin_session=([^;]+)/)[1],
    );
    const { payload } = await jwtVerify(
      token,
      new TextEncoder().encode(process.env.AUTH_SECRET),
    );
    assert.equal(payload.sub, "24");
    assert.equal(payload.av, 5);
    assert.equal(payload.role, "admin");
  } finally {
    if (previousSecret === undefined) delete process.env.AUTH_SECRET;
    else process.env.AUTH_SECRET = previousSecret;
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousNodeEnv;
  }
});

test("rejects driver sessions from the protected admin dashboard", async () => {
  const previousSecret = process.env.AUTH_SECRET;
  process.env.AUTH_SECRET = "test-only-auth-secret-that-is-long-enough";

  try {
    let driverCookie;
    await setDriverSessionCookie(
      { setHeader: (_name, value) => { driverCookie = value; } },
      "19",
      2,
    );
    const driverCookiePair = driverCookie.split(";")[0];
    const cookies = [
      driverCookiePair,
      driverCookiePair.replace(
        "silpatram_driver_session=",
        "silpatram_admin_session=",
      ),
    ];

    for (const cookie of cookies) {
      let statusCode;
      let result;
      const response = {
        status(status) {
          statusCode = status;
          return this;
        },
        json(body) {
          result = body;
          return body;
        },
      };

      await adminHandlers.dashboard(
        {
          method: "GET",
          headers: { cookie },
          url: "/api/admin/dashboard",
        },
        response,
      );

      assert.equal(statusCode, 401);
      assert.match(result.error, /ผู้ดูแลระบบ/);
    }
  } finally {
    if (previousSecret === undefined) delete process.env.AUTH_SECRET;
    else process.env.AUTH_SECRET = previousSecret;
  }
});
