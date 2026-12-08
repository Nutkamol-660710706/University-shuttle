import { SignJWT, jwtVerify } from "jose";
import { findAdminSessionById } from "../repositories/adminRepository.js";
import { getSigningKey } from "./authSession.js";

const cookieName = "silpatram_admin_session";
const sessionLifetimeSeconds = 12 * 60 * 60;

function isSecureCookie() {
  return process.env.NODE_ENV === "production" || process.env.VERCEL === "1";
}

function readSessionCookie(request) {
  const cookieHeader = request.headers?.cookie;
  if (typeof cookieHeader !== "string") return null;

  for (const part of cookieHeader.split(";")) {
    const [name, ...valueParts] = part.trim().split("=");
    if (name === cookieName) {
      try {
        return decodeURIComponent(valueParts.join("="));
      } catch {
        return null;
      }
    }
  }
  return null;
}

export async function setAdminSessionCookie(response, adminId, authVersion) {
  const token = await new SignJWT({ av: authVersion, role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(adminId))
    .setIssuedAt()
    .setExpirationTime(`${sessionLifetimeSeconds}s`)
    .sign(getSigningKey());
  const secure = isSecureCookie() ? "; Secure" : "";
  response.setHeader(
    "Set-Cookie",
    `${cookieName}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${sessionLifetimeSeconds}${secure}`,
  );
}

export function clearAdminSessionCookie(response) {
  const secure = isSecureCookie() ? "; Secure" : "";
  response.setHeader(
    "Set-Cookie",
    `${cookieName}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`,
  );
}

export async function getSessionAdmin(request) {
  const token = readSessionCookie(request);
  if (!token) return null;

  let payload;
  const signingKey = getSigningKey();
  try {
    ({ payload } = await jwtVerify(token, signingKey));
  } catch {
    return null;
  }

  if (payload.role !== "admin" || !payload.sub) return null;
  const admin = await findAdminSessionById(payload.sub);
  if (!admin || admin.authVersion !== payload.av) return null;
  delete admin.authVersion;
  return admin;
}
