
import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";

import {
    getTaskActivities
} from "../controllers/taskActivityController.js";

import { param } from "express-validator";
import validationMiddleware from "../middleware/validationMiddleware.js";

const router = express.Router();

// All routes require authentication
router.use(authMiddleware);

// Get Activity History of a Task
router.get(
    "/tasks/:taskId/activity",
    [
        param("taskId")
            .isMongoId()
            .withMessage("Invalid Task ID")
    ],
    validationMiddleware,
    getTaskActivities
);

export default router;
