
import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";
import roleMiddleware from "../middleware/roleMiddleware.js";

import { getEmployeePerformance } from "../controllers/performanceController.js";

import { query } from "express-validator";
import validationMiddleware from "../middleware/validationMiddleware.js";

const router = express.Router();

// Admin Only - Employee Performance
router.get(
    "/",
    authMiddleware,
    roleMiddleware("admin"),
    [
        query("projectId")
            .optional()
            .isMongoId()
            .withMessage("Invalid Project ID"),

        query("employeeId")
            .optional()
            .isMongoId()
            .withMessage("Invalid Employee ID")
    ],
    validationMiddleware,
    getEmployeePerformance
);

export default router;
