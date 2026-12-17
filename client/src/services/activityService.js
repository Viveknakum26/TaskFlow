import { API_URL, getAuthToken } from "./api.js";

const activityRequest = async (endpoint) => {
    const token = getAuthToken();

    if (!token) {
        throw new Error("Please login again.");
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
        method: "GET",
        headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
        },
    });

    let data;

    try {
        data = await response.json();
    } catch {
        throw new Error("Unable to read response from server.");
    }

    if (!response.ok) {
        throw new Error(data.message || "Activity request failed.");
    }

    return data;
};

// Get activity history for a task
export const getTaskActivities = async (taskId) => {
    const data = await activityRequest(`/tasks/${taskId}/activity`);
    return data.activities || [];
};