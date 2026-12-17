
import mongoose from "mongoose";
import Comment from "../models/Comment.js";
import Task from "../models/Task.js";
import Project from "../models/Project.js";
import { isTaskAssignedTo } from "../utils/taskAssignees.js";

// Create New Comment
export const createComment = async (req, res) => {
    try {
        const { taskId } = req.params;
        const { message } = req.body;

        // Validate Task ID
        if (!mongoose.isValidObjectId(taskId)) {
            return res.status(400).json({
                message: "Invalid Task ID"
            });
        }

        // Validate Comment Message
        if (typeof message !== "string" || !message.trim()) {
            return res.status(400).json({
                message: "Comment message is required"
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

        const isAssignedMember =
            isTaskAssignedTo(task.assignedTo, req.user.id) &&
            project.memberIds.some(
                memberId => memberId.toString() === req.user.id
            );

        if (!isAdmin && !isProjectManager && !isAssignedMember) {
            return res.status(403).json({
                message: "You don't have permission to comment on this task"
            });
        }

        // Create Comment
        const comment = await Comment.create({
            taskId: task._id,
            authorId: req.user.id,
            message: message.trim()
        });
        await comment.populate("authorId", "name email");

        return res.status(201).json({
            message: "Comment Created Successfully",
            comment
        });

    } catch (error) {
        console.error("Create Comment Error:", error.message);

        return res.status(500).json({
            message: "Something went wrong while creating comment"
        });
    }
};


// Get All Comments of a Task
export const getComments = async (req, res) => {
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

        if (!isAdmin && !isProjectManager && !isProjectMember) {
            return res.status(403).json({
                message: "You don't have permission to view these comments"
            });
        }

        // Retrieve Comments
        const comments = await Comment.find({ taskId })
            .populate("authorId", "name email")
            .sort({ createdAt: 1 });

        return res.status(200).json({
            message: "Comments Retrieved Successfully",
            count: comments.length,
            comments
        });

    } catch (error) {
        console.error("Get Comments Error:", error.message);

        return res.status(500).json({
            message: "Something went wrong while retrieving comments"
        });
    }
};


// Delete Comment
export const deleteComment = async (req, res) => {
    try {
        const { id } = req.params;

        // Validate Comment ID
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid Comment ID"
            });
        }

        // Find Comment
        const comment = await Comment.findById(id);

        if (!comment) {
            return res.status(404).json({
                message: "Comment Not Found"
            });
        }

        // Check Permission
        const isAdmin = req.user.role === "admin";

        const isAuthor =
            comment.authorId.toString() === req.user.id;

        if (!isAdmin && !isAuthor) {
            return res.status(403).json({
                message: "You don't have permission to delete this comment"
            });
        }

        // Delete Comment
        await Comment.findByIdAndDelete(id);

        return res.status(200).json({
            message: "Comment Deleted Successfully"
        });

    } catch (error) {
        console.error("Delete Comment Error:", error.message);

        return res.status(500).json({
            message: "Something went wrong while deleting comment"
        });
    }
};
