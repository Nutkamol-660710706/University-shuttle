import bcrypt from "bcryptjs";
import {
  clearLoginRateLimit,
  reserveLoginAttempt,
} from "../repositories/userRepository.js";
import {
  findAdminByUsername,
} from "../repositories/adminRepository.js";
import { AuthError } from "../services/authErrors.js";
import {
  assertSessionConfigured,
} from "../services/authSession.js";
import {
  clearAdminSessionCookie,
  getSessionAdmin,
  setAdminSessionCookie,
} from "../services/adminSession.js";
import { getClientIp, hashIdentifier } from "../services/requestIdentity.js";

const dummyHashPromise = bcrypt.hash("silpatram-invalid-admin", 12);

const demoDashboard = {
  periodLabel: "7 วันที่ผ่านมา",
  summary: {
    passengerCount: 2450,
    averagePassengersPerTrip: 14.4,
    averageOccupancyRate: 72,
    crowdedTrips: 18,
    overCapacityEvents: 3,
    peakPeriod: "07:30–08:30",
    peakPassengers: 438,
    lowestPeriod: "14:00–15:00",
    lowestPassengers: 42,
    serviceTrips: 170,
    averageTripMinutes: 22,
    onTimeRate: 91,
    vehiclesAtPeak: 5,
    waitingPassengers: 34,
    undersuppliedPeriods: 6,
    oversuppliedPeriods: 4,
  },
  occupancyDistribution: [
    { label: "ว่าง", value: 24 },
    { label: "ปานกลาง", value: 58 },
    { label: "หนาแน่น", value: 18 },
  ],
  hourlyPassengers: [
    { hour: "06", value: 92 },
    { hour: "07", value: 328 },
    { hour: "08", value: 438 },
    { hour: "09", value: 245 },
    { hour: "10", value: 156 },
    { hour: "11", value: 131 },
    { hour: "12", value: 204 },
    { hour: "13", value: 174 },
    { hour: "14", value: 42 },
    { hour: "15", value: 83 },
    { hour: "16", value: 226 },
    { hour: "17", value: 331 },
    { hour: "18", value: 0 },
  ],
  weekdayComparison: [
    { label: "จ.", value: 380 },
    { label: "อ.", value: 405 },
    { label: "พ.", value: 428 },
    { label: "พฤ.", value: 394 },
    { label: "ศ.", value: 355 },
  ],
  dayTypeComparison: [
    { label: "วันเรียน", value: 392 },
    { label: "วันหยุด", value: 244 },
  ],
  stopStats: [
    {
      stopNumber: 1,
      stopName: "ไปในมหาวิทยาลัย",
      boardings: 520,
      waiting: 180,
      alightings: 162,
      averageWaitMinutes: 5,
      crowded: true,
    },
    {
      stopNumber: 4,
      stopName: "หอสมุด",
      boardings: 418,
      waiting: 126,
      alightings: 205,
      averageWaitMinutes: 7,
      crowded: true,
    },
    {
      stopNumber: 5,
      stopName: "โรงอาหารเพชรรัตน์",
      boardings: 362,
      waiting: 114,
      alightings: 289,
      averageWaitMinutes: 8,
      crowded: false,
    },
    {
      stopNumber: 9,
      stopName: "ตลาดนัดอินดี้",
      boardings: 284,
      waiting: 98,
      alightings: 221,
      averageWaitMinutes: 9,
      crowded: false,
    },
    {
      stopNumber: 16,
      stopName: "อเมซอน",
      boardings: 196,
      waiting: 76,
      alightings: 148,
      averageWaitMinutes: 11,
      crowded: false,
    },
  ],
  demandSupply: [
    { period: "07:00", demand: 180, capacity: 150, vehicles: 3, waiting: 14 },
    { period: "08:00", demand: 214, capacity: 200, vehicles: 4, waiting: 11 },
    { period: "10:00", demand: 92, capacity: 150, vehicles: 3, waiting: 2 },
    { period: "12:00", demand: 156, capacity: 150, vehicles: 3, waiting: 8 },
    { period: "14:00", demand: 42, capacity: 150, vehicles: 3, waiting: 0 },
    { period: "17:00", demand: 192, capacity: 150, vehicles: 4, waiting: 9 },
  ],
};

function publicAdmin(admin) {
  return {
    id: admin.id,
    username: admin.username,
    fullName: admin.fullName,
  };
}

async function requireAdmin(request) {
  const admin = await getSessionAdmin(request);
  if (!admin) {
    throw new AuthError(401, "กรุณาเข้าสู่ระบบในฐานะผู้ดูแลระบบก่อน");
  }
  return admin;
}

export async function loginAdmin(request, response) {
  assertSessionConfigured();
  const rawUsername =
    typeof request.body?.username === "string"
      ? request.body.username.trim()
      : "";
  const username = rawUsername.length <= 32 ? rawUsername : "";
  const password =
    typeof request.body?.password === "string" ? request.body.password : "";
  const passwordWithinLimit = Buffer.byteLength(password, "utf8") <= 72;
  const ip = getClientIp(request);
  const usernameIpKey = hashIdentifier(`admin-login:${username.toLowerCase()}:${ip}`);
  const ipKey = hashIdentifier(`admin-login-ip:${ip}`);

  if (
    !(await reserveLoginAttempt(usernameIpKey)) ||
    !(await reserveLoginAttempt(ipKey))
  ) {
    throw new AuthError(429, "เข้าสู่ระบบไม่สำเร็จหลายครั้ง กรุณารอสักครู่");
  }

  const admin = username ? await findAdminByUsername(username) : null;
  const passwordMatches = await bcrypt.compare(
    passwordWithinLimit ? password : "",
    admin?.password_hash ?? (await dummyHashPromise),
  );
  if (!admin || !passwordMatches || !passwordWithinLimit) {
    throw new AuthError(401, "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง");
  }

  await clearLoginRateLimit(usernameIpKey);
  await clearLoginRateLimit(ipKey);
  await setAdminSessionCookie(response, admin.id, admin.auth_version);
  return { admin: publicAdmin(admin) };
}

export async function getCurrentAdmin(request) {
  return { admin: await getSessionAdmin(request) };
}

export async function logoutAdmin(_request, response) {
  clearAdminSessionCookie(response);
  return { message: "ออกจากระบบผู้ดูแลระบบแล้ว" };
}

export async function getAdminDashboard(request) {
  await requireAdmin(request);
  return {
    isDemo: true,
    dashboard: demoDashboard,
  };
}
