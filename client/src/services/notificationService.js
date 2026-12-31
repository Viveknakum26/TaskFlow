import { API_URL, getAuthToken } from "./api.js";

const notificationRequest = async (endpoint, options = {}) => {
    const token = getAuthToken();

    if (!token) {
        throw new Error("Please log in to view notifications.");
    }

    const response = await fetch(`${API_URL}/notifications${endpoint}`, {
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
        throw new Error("Unable to read the notifications response.");
    }

    if (!response.ok) {
        throw new Error(data.message || "Unable to update notifications.");
    }

    return data;
};

export const getNotifications = () => notificationRequest("");

export const claimNotificationToasts = () =>
    notificationRequest("/toasts/claim", { method: "POST" });

export const markNotificationRead = (notificationId) =>
    notificationRequest(`/${encodeURIComponent(notificationId)}/read`, {
        method: "PATCH"
    });

export const markAllNotificationsRead = () =>
    notificationRequest("/read-all", { method: "PATCH" });
