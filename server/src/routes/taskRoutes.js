
import express from "express";
import mongoose from "mongoose";

import authMiddleware from "../middleware/authMiddleware.js";

import {
    getTasks,
    getTaskById,
    createTask,
    updateTask,
    deleteTask
} from "../controllers/taskController.js";

import {
    body,
    param,
    query
} from "express-validator";

import validationMiddleware from "../middleware/validationMiddleware.js";

const router = express.Router();

// All Task APIs require Authentication
router.use(authMiddleware);

// Common Task ID Validation
const validateTaskId = [
    param("id")
        .isMongoId()
        .withMessage("Invalid Task ID")
];

const validateAssignedUsers = body("assignedTo")
    .optional({ nullable: true })
    .custom((value) => {
        if (value === "") return true;

        const assignedUsers = Array.isArray(value) ? value : [value];
        return assignedUsers.every((userId) =>
            mongoose.isValidObjectId(userId)
        );
    })
    .withMessage("Invalid Assigned User ID");

// GET All Tasks with Query Validation
router.get(
    "/",
    [
        query("search")
            .optional()
            .trim()
            .isLength({ max: 100 })
            .withMessage("Search must not exceed 100 characters"),

        query("projectId")
            .optional()
            .isMongoId()
            .withMessage("Invalid Project ID"),

        query("status")
            .optional()
            .isIn(["todo", "in_progress", "done"])
            .withMessage("Invalid Task Status"),

        query("priority")
            .optional()
            .isIn(["low", "medium", "high"])
            .withMessage("Invalid Task Priority"),

        query("assignedTo")
            .optional()
            .isMongoId()
            .withMessage("Invalid Assigned User ID"),

        query("sortBy")
            .optional()
            .isIn(["createdAt", "dueDate"])
            .withMessage("Invalid Sort Field"),

        query("sortOrder")
            .optional()
            .isIn(["asc", "desc"])
            .withMessage("Invalid Sort Order")
    ],
    validationMiddleware,
    getTasks
);

// CREATE Task
router.post(
    "/",
    [
        body("projectId")
            .isMongoId()
            .withMessage("Valid Project ID is required"),

        body("title")
            .trim()
            .notEmpty()
            .withMessage("Task title is required"),

        body("description")
            .optional()
            .isString()
            .withMessage("Description must be a string"),

        validateAssignedUsers,

        body("priority")
            .optional()
            .isIn(["low", "medium", "high"])
            .withMessage("Priority must be low, medium or high"),

        body("status")
            .optional()
            .isIn(["todo", "in_progress", "done"])
            .withMessage("Invalid Task Status"),

        body("dueDate")
            .optional({ nullable: true })
            .isISO8601()
            .withMessage("Due Date must be a valid date")
    ],
    validationMiddleware,
    createTask
);

// UPDATE Task
router.patch(
    "/:id",
    [
        ...validateTaskId,

        body("title")
            .optional()
            .trim()
            .notEmpty()
            .withMessage("Task title cannot be empty"),

        body("description")
            .optional()
            .isString()
            .withMessage("Description must be a string"),

        validateAssignedUsers,

        body("priority")
            .optional()
            .isIn(["low", "medium", "high"])
            .withMessage("Invalid Task Priority"),

        body("status")
            .optional()
            .isIn(["todo", "in_progress", "done"])
            .withMessage("Invalid Task Status"),

        body("dueDate")
            .optional({ nullable: true })
            .isISO8601()
            .withMessage("Due Date must be a valid date")
    ],
    validationMiddleware,
    updateTask
);

// DELETE Task
router.delete(
    "/:id",
    validateTaskId,
    validationMiddleware,
    deleteTask
);

// GET Task By ID
router.get(
    "/:id",
    validateTaskId,
    validationMiddleware,
    getTaskById
);

export default router;
