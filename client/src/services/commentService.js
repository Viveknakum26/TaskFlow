
import { API_URL, getAuthToken } from "./api.js";

const commentRequest = async (endpoint, options = {}) => {
    const token = getAuthToken();

    if (!token) {
        throw new Error("Please login again.");
    }

    const headers = {
        Authorization: `Bearer ${token}`,
        ...options.headers,
    };

    if (!(options.body instanceof FormData)) {
        headers["Content-Type"] = "application/json";
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers,
    });

    let data;

    try {
        data = await response.json();
    } catch {
        throw new Error("Unable to read response from server.");
    }

    if (!response.ok) {
        throw new Error(data.message || "Comment request failed.");
    }

    return data;
};

// Get comments for a task
export const getComments = async (taskId) => {
    const data = await commentRequest(
        `/tasks/${taskId}/comments`
    );

    return data.comments || [];
};

// Create a comment
export const createComment = async (taskId, message, attachments = []) => {
    const formData = new FormData();
    formData.append("message", message);
    attachments.forEach((file) => formData.append("attachments", file));

    const data = await commentRequest(
        `/tasks/${taskId}/comments`,
        {
            method: "POST",
            body: formData,
        }
    );

    return data.comment;
};

export const getCommentAttachment = async (commentId, fileId) => {
    const token = getAuthToken();

    if (!token) {
        throw new Error("Please login again.");
    }

    const response = await fetch(
        `${API_URL}/comments/${commentId}/attachments/${fileId}`,
        {
            headers: {
                Authorization: `Bearer ${token}`
            }
        }
    );

    if (!response.ok) {
        let data = {};
        try {
            data = await response.json();
        } catch {
            data.message = "Unable to download attachment.";
        }
        throw new Error(data.message || "Unable to download attachment.");
    }

    return response.blob();
};

// Delete a comment
export const deleteComment = async (commentId) => {
    return commentRequest(`/comments/${commentId}`, {
        method: "DELETE",
    });
};
