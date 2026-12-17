import { API_URL, getAuthToken } from "./api.js";

const userRequest = async (endpoint, options = {}) => {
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
        throw new Error(data.message || "User request failed.");
    }

    return data;
};

// Get all users (Admin)
export const getUsers = async () => {
    const data = await userRequest("/users");
    return data.users || [];
};

// Get logged-in user's project teams
export const getMyProjectTeams = async () => {
    const data = await userRequest("/users/my-team");
    return data.teams || [];
};

// Get logged-in user's profile
export const getMyProfile = async () => {
    const data = await userRequest("/users/me");
    return data.user;
};

// Update logged-in user's profile
export const updateMyProfile = async (profileData) => {
    const data = await userRequest("/users/me", {
        method: "PATCH",
        body: JSON.stringify(profileData),
    });

    return data.user;
};