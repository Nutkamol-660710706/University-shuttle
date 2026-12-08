import { Router } from "express";
import { adminHandlers } from "../controllers/adminHandlers.js";

const router = Router();

router.post("/admin/login", adminHandlers.login);
router.get("/admin/me", adminHandlers.currentAdmin);
router.post("/admin/logout", adminHandlers.logout);
router.get("/admin/dashboard", adminHandlers.dashboard);

export default router;
