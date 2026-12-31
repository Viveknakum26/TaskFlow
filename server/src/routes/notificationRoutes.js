import express from "express";
import { param } from "express-validator";
import authMiddleware from "../middleware/authMiddleware.js";
import validationMiddleware from "../middleware/validationMiddleware.js";
import {
    claimNotificationToasts,
    getNotifications,
    markAllNotificationsRead,
    markNotificationRead
} from "../controllers/notificationController.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/", getNotifications);
router.post("/toasts/claim", claimNotificationToasts);
router.patch("/read-all", markAllNotificationsRead);
router.patch(
    "/:id/read",
    [param("id").isMongoId().withMessage("Invalid Notification ID")],
    validationMiddleware,
    markNotificationRead
);

export default router;
