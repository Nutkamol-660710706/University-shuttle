import { createAuthHandler } from "./auth/authHandler.js";
import {
  getAdminDashboard,
  getCurrentAdmin,
  loginAdmin,
  logoutAdmin,
} from "./adminController.js";

export const adminHandlers = {
  login: createAuthHandler("POST", loginAdmin),
  currentAdmin: createAuthHandler("GET", getCurrentAdmin),
  logout: createAuthHandler("POST", logoutAdmin),
  dashboard: createAuthHandler("GET", getAdminDashboard),
};
