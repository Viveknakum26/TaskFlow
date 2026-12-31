
import mongoose from "mongoose";
import TaskActivity from "../models/TaskActivity.js";
import Task from "../models/Task.js";
import Project from "../models/Project.js";
import { isTaskAssignedTo } from "../utils/taskAssignees.js";

// Get All Activities of a Task
export const getTaskActivities = async (req, res) => {
    try {
        const { taskId } = req.params;

        // Validate Task ID
        if (!mongoose.isValidObjectId(taskId)) {
            return res.status(400).json({
                message: "Invalid Task ID"
            });
        }

        // Find Task
        const task = await Task.findById(taskId);

        if (!task) {
            return res.status(404).json({
                message: "Task Not Found"
            });
        }

        // Find Project
        const project = await Project.findById(task.projectId);

        if (!project) {
            return res.status(404).json({
                message: "Project Not Found"
            });
        }

        // Check User Permissions
        const isAdmin = req.user.role === "admin";

        const isProjectManager =
            project.projectManagerId.toString() === req.user.id;

        const isProjectMember = project.memberIds.some(
            memberId => memberId.toString() === req.user.id
        );
        const isAssignedToTask = isTaskAssignedTo(task.assignedTo, req.user.id);

        if (!isAdmin && !isProjectManager && !isProjectMember && !isAssignedToTask) {
            return res.status(403).json({
                message: "You don't have permission to view these activities"
            });
        }

        // Retrieve Activities
        const activities = await TaskActivity.find({ taskId })
            .populate("actorId", "name email")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            message: "Task Activities Retrieved Successfully",
            count: activities.length,
            activities
        });

    } catch (error) {
        console.error("Get Task Activities Error:", error.message);

        return res.status(500).json({
            message: "Something went wrong while retrieving task activities"
        });
    }
};


 // Create Task Activity
export const logTaskActivity = async ({
    taskId,
    actorId,
    action,
    details = {}
}) => {
    const activity = await TaskActivity.create({
        taskId,
        actorId,
        action,
        details
    });

    return activity;
};
