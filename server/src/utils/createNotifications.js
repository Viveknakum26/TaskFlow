import Notification from "../models/Notification.js";

export const createNotifications = async ({
    recipientIds,
    actorId,
    type,
    title,
    message,
    toastEligible = true,
    project,
    task = null
}) => {
    const uniqueRecipientIds = [
        ...new Set(
            (recipientIds || [])
                .map((recipientId) => String(recipientId))
                .filter((recipientId) =>
                    actorId ? recipientId !== String(actorId) : true
                )
        )
    ];

    if (uniqueRecipientIds.length === 0) return [];

    return Notification.insertMany(
        uniqueRecipientIds.map((recipientId) => ({
            recipientId,
            actorId,
            type,
            title,
            message,
            toastEligible,
            projectId: project._id,
            taskId: task?._id || null
        }))
    );
};
