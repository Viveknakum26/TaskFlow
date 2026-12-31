import express from "express";
import { query } from "express-validator";
import authMiddleware from "../middleware/authMiddleware.js";
import { getReports } from "../controllers/reportController.js";
import validationMiddleware from "../middleware/validationMiddleware.js";

const router = express.Router();

router.get(
    "/",
    authMiddleware,
    [query("projectId").optional().isMongoId().withMessage("Invalid Project ID")],
    validationMiddleware,
    getReports
);

export default router;
