
import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";

import {
    createProject,
    getProjects,
    getAvailableProjectMembers,
    getProjectById,
    updateProject,
    deleteProject,
    addProjectMember,
    removeProjectMember
} from "../controllers/projectController.js";

import { body, param } from "express-validator";
import validationMiddleware from "../middleware/validationMiddleware.js";

const router = express.Router();

// Common Project ID Validation
const validateProjectId = [
    param("id")
        .isMongoId()
        .withMessage("Invalid Project ID")
];

// Create Project
router.post(
    "/",
    authMiddleware,
    [
        body("name")
            .trim()
            .notEmpty()
            .withMessage("Project name is required")
            .isLength({ max: 100 })
            .withMessage("Project name cannot exceed 100 characters"),

        body("description")
            .optional()
            .isString()
            .withMessage("Description must be a string"),

        body("status")
            .optional()
            .isIn(["active", "completed"])
            .withMessage("Status must be active or completed")
    ],
    validationMiddleware,
    createProject
);

// Get Accessible Projects
router.get("/", authMiddleware, getProjects);


// Get Available Project Members
router.get(
    "/:id/available-members",
    authMiddleware,
    validateProjectId,
    validationMiddleware,
    getAvailableProjectMembers
);

// Get Project By ID
router.get(
    "/:id",
    authMiddleware,
    validateProjectId,
    validationMiddleware,
    getProjectById
);

// Update Project
router.patch(
    "/:id",
    authMiddleware,
    [
        ...validateProjectId,

        body("name")
            .optional()
            .trim()
            .notEmpty()
            .withMessage("Project name cannot be empty")
            .isLength({ max: 100 })
            .withMessage("Project name cannot exceed 100 characters"),

        body("description")
            .optional()
            .isString()
            .withMessage("Description must be a string"),

        body("status")
            .optional()
            .isIn(["active", "completed"])
            .withMessage("Status must be active or completed")
    ],
    validationMiddleware,
    updateProject
);

// Delete Project
router.delete(
    "/:id",
    authMiddleware,
    validateProjectId,
    validationMiddleware,
    deleteProject
);

// Add Project Member
router.post(
    "/:id/members",
    authMiddleware,
    [
        ...validateProjectId,

        body("userId")
            .isMongoId()
            .withMessage("Valid User ID is required")
    ],
    validationMiddleware,
    addProjectMember
);

// Remove Project Member
router.delete(
    "/:id/members/:userId",
    authMiddleware,
    [
        ...validateProjectId,

        param("userId")
            .isMongoId()
            .withMessage("Invalid User ID")
    ],
    validationMiddleware,
    removeProjectMember
);

export default router;
