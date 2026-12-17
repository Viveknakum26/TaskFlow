
import { API_URL, getAuthToken } from "./api.js";

// Common Project API Request
const projectRequest = async (endpoint, options = {}) => {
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
        throw new Error(data.message || "Project request failed.");
    }

    return data;
};

// Get all accessible projects
export const getProjects = async () => {
    const data = await projectRequest("/projects");
    return data.projects || [];
};

// Create a new project
export const createProject = async (projectData) => {
    return await projectRequest("/projects", {
        method: "POST",
        body: JSON.stringify(projectData)
    });
};

// Get single project details
export const getProjectById = async (projectId) => {
    const data = await projectRequest(`/projects/${projectId}`);
    return data.project;
};

// Update project details
export const updateProject = async (projectId, projectData) => {
    return await projectRequest(`/projects/${projectId}`, {
        method: "PATCH",
        body: JSON.stringify(projectData)
    });
};

// Delete a project
export const deleteProject = async (projectId) => {
    return await projectRequest(`/projects/${projectId}`, {
        method: "DELETE"
    });
};

// Add Member to Project
export const addProjectMember = async (projectId, userId) => {
    return await projectRequest(`/projects/${projectId}/members`, {
        method: "POST",
        body: JSON.stringify({ userId })
    });
};

// Remove Member from Project
export const removeProjectMember = async (projectId, userId) => {
    return await projectRequest(
        `/projects/${projectId}/members/${userId}`,
        { method: "DELETE" }
    );
};

// Get Available Project Members
export const getAvailableProjectMembers = async (projectId) => {
    return await projectRequest(
        `/projects/${projectId}/available-members`
    );
};
