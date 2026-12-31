
import express from "express";
import multer from "multer";
import authMiddleware from "../middleware/authMiddleware.js";

import {
    createComment,
    getComments,
    deleteComment,
    downloadCommentAttachment
} from "../controllers/commentController.js";

import { body, param } from "express-validator";
import validationMiddleware from "../middleware/validationMiddleware.js";

const router = express.Router();
const allowedAttachmentTypes = new Map([
    [".aac", "audio/aac"],
    [".csv", "text/csv"],
    [".doc", "application/msword"],
    [".docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
    [".flac", "audio/flac"],
    [".gif", "image/gif"],
    [".jpeg", "image/jpeg"],
    [".jpg", "image/jpeg"],
    [".m4a", "audio/mp4"],
    [".mp3", "audio/mpeg"],
    [".mp4", "video/mp4"],
    [".ogg", "audio/ogg"],
    [".pdf", "application/pdf"],
    [".png", "image/png"],
    [".ppt", "application/vnd.ms-powerpoint"],
    [".pptx", "application/vnd.openxmlformats-officedocument.presentationml.presentation"],
    [".rtf", "application/rtf"],
    [".txt", "text/plain"],
    [".wav", "audio/wav"],
    [".webm", "audio/webm"],
    [".webp", "image/webp"],
    [".xls", "application/vnd.ms-excel"],
    [".xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
    [".zip", "application/zip"]
]);

const attachmentUpload = multer({
    storage: multer.memoryStorage(),
    limits: {
        files: 5,
        fileSize: 12 * 1024 * 1024,
        fields: 1,
        parts: 6
    },
    fileFilter: (req, file, callback) => {
        const fileName = file.originalname
            .split(/[\\/]/)
            .pop();
        const extensionIndex = fileName.lastIndexOf(".");
        const extension = extensionIndex >= 0
            ? fileName.slice(extensionIndex).toLowerCase()
            : "";

        if (!allowedAttachmentTypes.has(extension)) {
            return callback(
                new Error("This file type is not supported for task comments.")
            );
        }

        callback(null, true);
    }
});

const parseAttachments = (req, res, next) => {
    attachmentUpload.array("attachments", 5)(req, res, (error) => {
        if (!error) return next();

        const status =
            error instanceof multer.MulterError &&
            error.code === "LIMIT_FILE_SIZE"
                ? 413
                : 400;

        return res.status(status).json({
            message: status === 413
                ? "Each attachment must be 12 MB or smaller."
                : error.message || "Unable to process attachments."
        });
    });
};

// Protect all Comment Routes
router.use(authMiddleware);

// Create Comment
router.post(
    "/tasks/:taskId/comments",
    [
        param("taskId")
            .isMongoId()
            .withMessage("Invalid Task ID")
    ],
    validationMiddleware,
    parseAttachments,
    body("message")
        .optional()
        .isString()
        .isLength({ max: 1000 })
        .withMessage("Comment cannot exceed 1000 characters"),
    validationMiddleware,
    createComment
);

// Get Comments
router.get(
    "/tasks/:taskId/comments",
    [
        param("taskId")
            .isMongoId()
            .withMessage("Invalid Task ID")
    ],
    validationMiddleware,
    getComments
);

router.get(
    "/comments/:id/attachments/:fileId",
    [
        param("id")
            .isMongoId()
            .withMessage("Invalid Comment ID"),
        param("fileId")
            .isMongoId()
            .withMessage("Invalid Attachment ID")
    ],
    validationMiddleware,
    downloadCommentAttachment
);

// Delete Comment
router.delete(
    "/comments/:id",
    [
        param("id")
            .isMongoId()
            .withMessage("Invalid Comment ID")
    ],
    validationMiddleware,
    deleteComment
);

export default router;
