
import mongoose from "mongoose";
import Comment from "../models/Comment.js";
import Task from "../models/Task.js";
import Project from "../models/Project.js";
import {
    getTaskAssigneeIds,
    isTaskAssignedTo
} from "../utils/taskAssignees.js";
import { createNotifications } from "../utils/createNotifications.js";

const getAttachmentBucket = () => new mongoose.mongo.GridFSBucket(
    mongoose.connection.db,
    { bucketName: "taskCommentAttachments" }
);

const getAttachmentMimeType = (fileName) => {
    const safeName = fileName
        .split(/[\\/]/)
        .pop();
    const extensionIndex = safeName.lastIndexOf(".");
    const extension = extensionIndex >= 0
        ? safeName.slice(extensionIndex).toLowerCase()
        : "";
    const mimeTypes = {
        ".aac": "audio/aac",
        ".csv": "text/csv",
        ".doc": "application/msword",
        ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        ".flac": "audio/flac",
        ".gif": "image/gif",
        ".jpeg": "image/jpeg",
        ".jpg": "image/jpeg",
        ".m4a": "audio/mp4",
        ".mp3": "audio/mpeg",
        ".mp4": "video/mp4",
        ".ogg": "audio/ogg",
        ".pdf": "application/pdf",
        ".png": "image/png",
        ".ppt": "application/vnd.ms-powerpoint",
        ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        ".rtf": "application/rtf",
        ".txt": "text/plain",
        ".wav": "audio/wav",
        ".webm": "audio/webm",
        ".webp": "image/webp",
        ".xls": "application/vnd.ms-excel",
        ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        ".zip": "application/zip"
    };

    return mimeTypes[extension] || "application/octet-stream";
};

const uploadAttachment = (bucket, file, metadata) => new Promise(
    (resolve, reject) => {
        const safeName = file.originalname
            .replace(/\\/g, "/")
            .split("/")
            .pop()
            .replace(/[\u0000-\u001f\u007f]/g, "_")
            .slice(0, 200);
        const stream = bucket.openUploadStream(safeName, { metadata });

        stream.once("error", reject);
        stream.once("finish", () => resolve(stream.id));
        stream.end(file.buffer);
    }
);

// Create New Comment
export const createComment = async (req, res) => {
    const uploadedFileIds = [];
    let commentSaved = false;

    try {
        const { taskId } = req.params;
        const message = typeof req.body.message === "string"
            ? req.body.message.trim()
            : "";
        const files = req.files || [];

        // Validate Task ID
        if (!mongoose.isValidObjectId(taskId)) {
            return res.status(400).json({
                message: "Invalid Task ID"
            });
        }

        // Validate Comment Message
        if (!message && files.length === 0) {
            return res.status(400).json({
                message: "Add a message or at least one attachment."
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
            (memberId) => memberId.toString() === req.user.id
        );
        const isAssignedMember = isTaskAssignedTo(task.assignedTo, req.user.id);

        if (!isAdmin && !isProjectManager && !isProjectMember && !isAssignedMember) {
            return res.status(403).json({
                message: "You don't have permission to comment on this task"
            });
        }

        const comment = new Comment({
            taskId: task._id,
            authorId: req.user.id,
            message
        });

        if (files.length > 0) {
            const bucket = getAttachmentBucket();

            for (const file of files) {
                const fileId = await uploadAttachment(bucket, file, {
                    commentId: comment._id.toString(),
                    taskId: task._id.toString(),
                    uploaderId: req.user.id
                });

                uploadedFileIds.push(fileId);
                comment.attachments.push({
                    fileId,
                    name: file.originalname
                        .replace(/\\/g, "/")
                        .split("/")
                        .pop()
                        .replace(/[\u0000-\u001f\u007f]/g, "_")
                        .slice(0, 200),
                    mimeType: getAttachmentMimeType(file.originalname),
                    size: file.size
                });
            }
        }

        await comment.save();
        commentSaved = true;
        await comment.populate("authorId", "name email");

        await createNotifications({
            recipientIds: [
                ...getTaskAssigneeIds(task.assignedTo),
                task.createdBy,
                project.projectManagerId
            ],
            actorId: req.user.id,
            type: "task_commented",
            title: "New task comment",
            message: `A new comment was added to "${task.title}" in "${project.name}".`,
            toastEligible: false,
            project,
            task
        });

        return res.status(201).json({
            message: "Comment Created Successfully",
            comment
        });

    } catch (error) {
        console.error("Create Comment Error:", error.message);

        if (!commentSaved && uploadedFileIds.length > 0) {
            const bucket = getAttachmentBucket();
            await Promise.allSettled(
                uploadedFileIds.map((fileId) => bucket.delete(fileId))
            );
        }

        return res.status(500).json({
            message: "Something went wrong while creating comment"
        });
    }
};

export const downloadCommentAttachment = async (req, res) => {
    try {
        const { id, fileId } = req.params;

        if (
            !mongoose.isValidObjectId(id) ||
            !mongoose.isValidObjectId(fileId)
        ) {
            return res.status(400).json({
                message: "Invalid attachment request"
            });
        }

        const comment = await Comment.findById(id);
        const attachment = comment?.attachments.find(
            (item) => item.fileId.toString() === fileId
        );

        if (!comment || !attachment) {
            return res.status(404).json({
                message: "Attachment Not Found"
            });
        }

        const task = await Task.findById(comment.taskId);
        const project = task
            ? await Project.findById(task.projectId)
            : null;

        if (!task || !project) {
            return res.status(404).json({
                message: "Related task or project was not found"
            });
        }

        const isAdmin = req.user.role === "admin";
        const isProjectManager =
            project.projectManagerId.toString() === req.user.id;
        const isProjectMember = project.memberIds.some(
            (memberId) => memberId.toString() === req.user.id
        );
        const isAssignedToTask = isTaskAssignedTo(task.assignedTo, req.user.id);

        if (!isAdmin && !isProjectManager && !isProjectMember && !isAssignedToTask) {
            return res.status(403).json({
                message: "You don't have permission to access this attachment"
            });
        }

        const bucket = getAttachmentBucket();
        const file = await bucket.find({
            _id: attachment.fileId,
            "metadata.commentId": comment._id.toString()
        }).next();

        if (!file) {
            return res.status(404).json({
                message: "Attachment Not Found"
            });
        }

        const safeName = attachment.name.replace(/[\r\n"]/g, "_");
        const safeMimeType = /^[\w.+-]+\/[\w.+-]+$/.test(attachment.mimeType)
            ? attachment.mimeType
            : "application/octet-stream";

        res.setHeader("Content-Type", safeMimeType);
        res.setHeader(
            "Content-Disposition",
            `attachment; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(attachment.name)}`
        );
        res.setHeader("Content-Length", attachment.size);
        res.setHeader("Cache-Control", "private, no-store");
        res.setHeader("X-Content-Type-Options", "nosniff");

        const downloadStream = bucket.openDownloadStream(attachment.fileId);
        downloadStream.on("error", (error) => {
            console.error("Download Comment Attachment Error:", error.message);
            if (!res.headersSent) {
                res.status(500).json({
                    message: "Unable to download attachment"
                });
            } else {
                res.destroy(error);
            }
        });
        downloadStream.pipe(res);
    } catch (error) {
        console.error("Download Comment Attachment Error:", error.message);

        if (!res.headersSent) {
            return res.status(500).json({
                message: "Unable to download attachment"
            });
        }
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
        const isAssignedToTask = isTaskAssignedTo(task.assignedTo, req.user.id);

        if (!isAdmin && !isProjectManager && !isProjectMember && !isAssignedToTask) {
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

        if (comment.attachments?.length) {
            const bucket = getAttachmentBucket();
            const cleanupResults = await Promise.allSettled(
                comment.attachments.map(({ fileId }) => bucket.delete(fileId))
            );
            cleanupResults
                .filter((result) => result.status === "rejected")
                .forEach((result) => {
                    console.error(
                        "Comment Attachment Cleanup Error:",
                        result.reason.message
                    );
                });
        }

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
