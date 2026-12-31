import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import { getDashboardStats } from "../controllers/dashboardController.js";
import { query } from "express-validator";
import validationMiddleware from "../middleware/validationMiddleware.js";

const router = express.Router();

router.get(
    "/stats",
    authMiddleware,
    [query("projectId").optional().isMongoId().withMessage("Invalid Project ID")],
    validationMiddleware,
    getDashboardStats
);

export default router;
