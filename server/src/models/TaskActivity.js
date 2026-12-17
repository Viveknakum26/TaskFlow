
import mongoose from "mongoose";

const taskActivitySchema = new mongoose.Schema(
    {
        taskId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Task",
            required: true
        },

        actorId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        action: {
            type: String,
            required: true,
            trim: true
        },

        details: {
            type: mongoose.Schema.Types.Mixed,
            default: {}
        }
    },
    {
        timestamps: true
    }
);

taskActivitySchema.index({ taskId: 1, createdAt: -1 });

const TaskActivity = mongoose.model(
    "TaskActivity",
    taskActivitySchema
);

export default TaskActivity;

