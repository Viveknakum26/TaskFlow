
import { API_URL, getAuthToken } from "./api.js";

const commentRequest = async (endpoint, options = {}) => {
    const token = getAuthToken();

    if (!token) {
        throw new Error("Please login again.");
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            ...options.headers,
        },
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
export const createComment = async (taskId, message) => {
    const data = await commentRequest(
        `/tasks/${taskId}/comments`,
        {
            method: "POST",
            body: JSON.stringify({ message }),
        }
    );

    return data.comment;
};

// Delete a comment
export const deleteComment = async (commentId) => {
    return commentRequest(`/comments/${commentId}`, {
        method: "DELETE",
    });
};
