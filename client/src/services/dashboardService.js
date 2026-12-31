
import { API_URL, getAuthToken } from "./api.js";

// Common API Response Handler
const handleApiResponse = async (response, endpoint) => {
    const responseBytes = new Uint8Array(await response.arrayBuffer());

    const isGzip =
        responseBytes[0] === 0x1f &&
        responseBytes[1] === 0x8b;

    let responseText;

    if (isGzip) {
        if (typeof DecompressionStream === "undefined") {
            throw new Error(
                `${endpoint}: Server returned gzip-compressed data that this browser cannot decode.`
            );
        }

        const decompressedStream = new Blob([responseBytes])
            .stream()
            .pipeThrough(new DecompressionStream("gzip"));

        responseText = await new Response(decompressedStream).text();
    } else {
        responseText = new TextDecoder().decode(responseBytes);
    }

    if (!responseText.trim()) {
        throw new Error(
            `${endpoint}: Server returned an empty response. Status: ${response.status}`
        );
    }

    let data;

    try {
        data = JSON.parse(responseText.replace(/^\uFEFF/, ""));
    } catch {
        throw new Error(
            `${endpoint}: Invalid JSON response. Status: ${response.status}. Response received: ${responseText.slice(0, 300)}`
        );
    }

    if (!response.ok) {
        throw new Error(data.message || `${endpoint}: Request failed.`);
    }

    return data;
};

// Common Authentication Headers
const getHeaders = () => {
    const token = getAuthToken();

    if (!token) {
        throw new Error(
            "Authentication token not found. Please login again."
        );
    }

    return {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
    };
};

// Get Dashboard Statistics
export const getDashboardStats = async (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.projectId) params.set("projectId", filters.projectId);
    const query = params.toString();
    const response = await fetch(`${API_URL}/dashboard/stats${query ? `?${query}` : ""}`, {
        method: "GET",
        headers: getHeaders(),
    });

    const data = await handleApiResponse(
        response,
        "/dashboard/stats"
    );

    return data.statistics || data;
};

// Get Dashboard Projects
export const getDashboardProjects = async () => {
    const response = await fetch(`${API_URL}/projects`, {
        method: "GET",
        headers: getHeaders(),
    });

    const data = await handleApiResponse(response, "/projects");

    return Array.isArray(data)
        ? data
        : data.projects || [];
};

// Get Dashboard My Tasks
export const getDashboardMyTasks = async (projectId = "") => {
    const savedUser =
        localStorage.getItem("user") ||
        sessionStorage.getItem("user");

    if (!savedUser) {
        throw new Error(
            "User information not found. Please login again."
        );
    }

    let user;

    try {
        user = JSON.parse(savedUser);
    } catch {
        throw new Error(
            "Saved user information is invalid. Please login again."
        );
    }

    const userId = user?._id || user?.id;

    if (!userId) {
        throw new Error(
            "User ID is missing from saved login information."
        );
    }

    const params = new URLSearchParams({ assignedTo: userId });
    if (projectId) params.set("projectId", projectId);

    const response = await fetch(
        `${API_URL}/tasks?${params.toString()}`,
        {
            method: "GET",
            headers: getHeaders(),
        }
    );

    const data = await handleApiResponse(response, "/tasks");

    return Array.isArray(data)
        ? data
        : data.tasks || [];
};
