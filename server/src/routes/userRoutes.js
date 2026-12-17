
import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";
import roleMiddleware from "../middleware/roleMiddleware.js";

import {
    getUsers,
    getMyProjectTeams,
    getMyProfile,
    updateMyProfile
} from "../controllers/userController.js";

import { body } from "express-validator";
import validationMiddleware from "../middleware/validationMiddleware.js";

const router = express.Router();

// All routes require authentication
router.use(authMiddleware);

// Get teams from projects accessible to logged-in user
router.get("/my-team", getMyProjectTeams);

// Admin Only - Get All Users
router.get("/", roleMiddleware("admin"), getUsers);

// Get Logged-in User Profile
router.get("/me", getMyProfile);

// Update Logged-in User Profile
router.patch(
    "/me",
    [
        body("name")
            .optional()
            .trim()
            .notEmpty()
            .withMessage("Name cannot be empty"),

        body("email")
            .optional()
            .trim()
            .isEmail()
            .withMessage("Please enter a valid email address")
    ],
    validationMiddleware,
    updateMyProfile
);

export default router;
