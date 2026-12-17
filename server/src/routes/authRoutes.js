import express from "express";

import {
    registerUser,
    loginUser,
    forgotPassword,
    resetPassword,
    getCurrentUser
} from "../controllers/authController.js";

import authMiddleware from "../middleware/authMiddleware.js";

import { body } from "express-validator";
import validationMiddleware from "../middleware/validationMiddleware.js";

const router = express.Router();

// Register API
router.post(
    "/register",
    [
        body("name")
            .trim()
            .notEmpty()
            .withMessage("Name is required"),

        body("email")
            .trim()
            .isEmail()
            .withMessage("Please enter a valid email address"),

        body("password")
            .isLength({ min: 8 })
            .withMessage("Password must be at least 8 characters long")
    ],
    validationMiddleware,
    registerUser
);

// Login API
router.post(
    "/login",
    [
        body("email")
            .trim()
            .isEmail()
            .withMessage("Please enter a valid email address"),

        body("password")
            .notEmpty()
            .withMessage("Password is required")
    ],
    validationMiddleware,
    loginUser
);

// Forgot Password API
router.post(
    "/forgot-password",
    [
        body("email")
            .trim()
            .isEmail()
            .withMessage("Please enter a valid email address")
    ],
    validationMiddleware,
    forgotPassword
);

// Reset Password API
router.post(
    "/reset-password/:token",
    [
        body("password")
            .isLength({ min: 8 })
            .withMessage("Password must be at least 8 characters long"),

        body("confirmPassword")
            .notEmpty()
            .withMessage("Confirm Password is required")
    ],
    validationMiddleware,
    resetPassword
);

// Get Current Logged-in User API
router.get("/me", authMiddleware, getCurrentUser);

export default router;