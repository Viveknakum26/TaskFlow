import mongoose from "mongoose";
import Notification from "../models/Notification.js";

const MAX_TOASTS_PER_CLAIM = 3;
const NOTIFICATION_LIST_LIMIT = 50;

export const getNotifications = async (req, res) => {
    try {
        const recipientId = req.user.id;
        const [notifications, unreadCount] = await Promise.all([
            Notification.find({ recipientId })
                .sort({ createdAt: -1 })
                .limit(NOTIFICATION_LIST_LIMIT)
                .lean(),
            Notification.countDocuments({ recipientId, readAt: null })
        ]);

        return res.status(200).json({ notifications, unreadCount });
    } catch (error) {
        console.error("Get Notifications Error:", error.message);
        return res.status(500).json({
            message: "Unable to load notifications right now."
        });
    }
};

export const claimNotificationToasts = async (req, res) => {
    try {
        const claimedNotifications = [];

        while (claimedNotifications.length < MAX_TOASTS_PER_CLAIM) {
            const notification = await Notification.findOneAndUpdate(
                {
                    recipientId: req.user.id,
                    toastShownAt: null,
                    toastEligible: true
                },
                {
                    $set: { toastShownAt: new Date() }
                },
                {
                    new: true,
                    sort: { createdAt: -1 }
                }
            ).lean();

            if (!notification) break;
            claimedNotifications.push(notification);
        }

        return res.status(200).json({ notifications: claimedNotifications });
    } catch (error) {
        console.error("Claim Notification Toasts Error:", error.message);
        return res.status(500).json({
            message: "Unable to load new notification alerts right now."
        });
    }
};

export const markNotificationRead = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({ message: "Invalid Notification ID" });
        }

        const notification = await Notification.findOneAndUpdate(
            { _id: id, recipientId: req.user.id, readAt: null },
            { $set: { readAt: new Date() } },
            { new: true }
        ).lean();

        if (!notification) {
            const existingNotification = await Notification.exists({
                _id: id,
                recipientId: req.user.id
            });

            if (!existingNotification) {
                return res.status(404).json({ message: "Notification not found" });
            }
        }

        const unreadCount = await Notification.countDocuments({
            recipientId: req.user.id,
            readAt: null
        });

        return res.status(200).json({ unreadCount });
    } catch (error) {
        console.error("Mark Notification Read Error:", error.message);
        return res.status(500).json({
            message: "Unable to update notification right now."
        });
    }
};

export const markAllNotificationsRead = async (req, res) => {
    try {
        await Notification.updateMany(
            { recipientId: req.user.id, readAt: null },
            { $set: { readAt: new Date() } }
        );

        return res.status(200).json({ unreadCount: 0 });
    } catch (error) {
        console.error("Mark All Notifications Read Error:", error.message);
        return res.status(500).json({
            message: "Unable to update notifications right now."
        });
    }
};
