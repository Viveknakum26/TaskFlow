import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
    {
        recipientId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        actorId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        type: {
            type: String,
            enum: [
                "project_added",
                "project_status_changed",
                "task_assigned",
                "task_status_changed",
                "task_commented"
            ],
            required: true
        },
        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 120
        },
        message: {
            type: String,
            required: true,
            trim: true,
            maxlength: 500
        },
        projectId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Project",
            required: true
        },
        taskId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Task",
            default: null
        },
        toastEligible: {
            type: Boolean,
            default: true
        },
        readAt: {
            type: Date,
            default: null
        },
        toastShownAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

notificationSchema.index({ recipientId: 1, createdAt: -1 });
notificationSchema.index({
    recipientId: 1,
    toastEligible: 1,
    toastShownAt: 1,
    createdAt: -1
});

const Notification = mongoose.model("Notification", notificationSchema);

export default Notification;
