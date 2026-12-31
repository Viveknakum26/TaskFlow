
import mongoose from "mongoose";

const commentSchema = new mongoose.Schema(
    {
        taskId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Task",
            required: true
        },

        authorId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        message: {
            type: String,
            trim: true,
            default: "",
            maxlength: 1000
        },

        attachments: {
            type: [
                {
                    fileId: {
                        type: mongoose.Schema.Types.ObjectId,
                        required: true
                    },
                    name: {
                        type: String,
                        required: true
                    },
                    mimeType: {
                        type: String,
                        default: "application/octet-stream"
                    },
                    size: {
                        type: Number,
                        required: true
                    }
                }
            ],
            default: []
        }
    },
    {
        timestamps: true
    }
);

commentSchema.index({ taskId: 1 });

const Comment = mongoose.model("Comment", commentSchema);

export default Comment;

