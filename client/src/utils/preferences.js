export const THEME_CHANGED_EVENT = "taskflow:theme-changed";
export const NOTIFICATIONS_CHANGED_EVENT = "taskflow:notifications-changed";

export const getNotificationsPreferenceKey = (user) =>
    `taskflow-notifications-enabled:${user?.id || user?._id || user?.email || "guest"}`;
