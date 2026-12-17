
import mongoose from "mongoose";

const projectSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            default: ""
        },

        status: {
            type: String,
            enum: ["active", "completed"],
            default: "active"
        },

        projectManagerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        memberIds: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User"
            }
        ]
    },
    {
        timestamps: true
    }
);

// Indexes for project access queries
projectSchema.index({ projectManagerId: 1 });
projectSchema.index({ memberIds: 1 });

const Project = mongoose.model("Project", projectSchema);

export default Project;
