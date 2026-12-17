
import { API_URL, getAuthToken } from "./api.js";

// Common Task API Request
const taskRequest = async (endpoint, options = {}) => {
    const token = getAuthToken();

    if (!token) {
        throw new Error("Please login again.");
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            ...options.headers
        }
    });

    let data;

    try {
        data = await response.json();
    } catch {
        throw new Error("Unable to read response from server.");
    }

    if (!response.ok) {
        throw new Error(data.message || "Something went wrong.");
    }

    return data;
};

// Get All Tasks (Search, Filter and Sorting)
export const getTasks = async (filters = {}) => {
    const queryParams = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
            queryParams.append(key, value);
        }
    });

    const queryString = queryParams.toString();
    const endpoint = queryString
        ? `/tasks?${queryString}`
        : "/tasks";

    const data = await taskRequest(endpoint);

    return data.tasks || data;
};

// Get Task By ID
export const getTaskById = async (taskId) => {
    const data = await taskRequest(`/tasks/${taskId}`);
    return data.task || data;
};

// Create Task
export const createTask = async (taskData) => {
    return await taskRequest("/tasks", {
        method: "POST",
        body: JSON.stringify(taskData)
    });
};

// Update Task
export const updateTask = async (taskId, taskData) => {
    return await taskRequest(`/tasks/${taskId}`, {
        method: "PATCH",
        body: JSON.stringify(taskData)
    });
};

// Delete Task
export const deleteTask = async (taskId) => {
    return await taskRequest(`/tasks/${taskId}`, {
        method: "DELETE"
    });
};
