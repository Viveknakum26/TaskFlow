
import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";

import {
    createComment,
    getComments,
    deleteComment
} from "../controllers/commentController.js";

import { body, param } from "express-validator";
import validationMiddleware from "../middleware/validationMiddleware.js";

const router = express.Router();

// Protect all Comment Routes
router.use(authMiddleware);

// Create Comment
router.post(
    "/tasks/:taskId/comments",
    [
        param("taskId")
            .isMongoId()
            .withMessage("Invalid Task ID"),

        body("message")
            .trim()
            .notEmpty()
            .withMessage("Comment message is required")
            .isLength({ max: 1000 })
            .withMessage("Comment cannot exceed 1000 characters")
    ],
    validationMiddleware,
    createComment
);

// Get Comments
router.get(
    "/tasks/:taskId/comments",
    [
        param("taskId")
            .isMongoId()
            .withMessage("Invalid Task ID")
    ],
    validationMiddleware,
    getComments
);

// Delete Comment
router.delete(
    "/comments/:id",
    [
        param("id")
            .isMongoId()
            .withMessage("Invalid Comment ID")
    ],
    validationMiddleware,
    deleteComment
);

export default router;
