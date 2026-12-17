
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import AppSelect from "./AppSelect";
import {
    getNotificationsPreferenceKey,
    NOTIFICATIONS_CHANGED_EVENT,
    THEME_CHANGED_EVENT
} from "../utils/preferences";

const BellIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"
        aria-hidden="true">
        <path d="M18 9a6 6 0 0 0-12 0c0 7-2.5 7-2.5 9h17C20.5 16 18 16 18 9Zm-8 12h4" />
    </svg>
);

const RefreshIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"
        aria-hidden="true">
        <path d="M20 7v5h-5" />
        <path d="M19.2 12a7.3 7.3 0 1 1-2.1-5.2L20 12" />
    </svg>
);

const ThemeIcon = ({ isDark }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"
        aria-hidden="true">
        {isDark ? (
            <>
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2.5v2m0 15v2m9.5-9.5h-2m-15 0h-2m16.2-6.2-1.4 1.4m-10.6 10.6-1.4 1.4m13.4 0-1.4-1.4M6.7 6.7 5.3 5.3" />
            </>
        ) : (
            <path d="M20.2 14A8.4 8.4 0 0 1 10 3.8 8.5 8.5 0 1 0 20.2 14Z" />
        )}
    </svg>
);

const UserIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"
        aria-hidden="true">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
    </svg>
);

const SettingsIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"
        aria-hidden="true">
        <circle cx="12" cy="12" r="3" />
        <path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.7-1.4-2.4L5.3 15a8 8 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.7-1L9 7.4h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a8 8 0 0 1-.1 2Z" />
    </svg>
);

const LogoutIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"
        aria-hidden="true">
        <path d="M10 17l5-5-5-5m5 5H3" />
        <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
    </svg>
);

const createDefaultNotifications = () => [
    {
        id: 1,
        title: "New task assigned",
        message: "You have been assigned a new task.",
        time: "10 minutes ago",
        read: false
    },
    {
        id: 2,
        title: "Project update",
        message: "Website Redesign progress has been updated.",
        time: "1 hour ago",
        read: false
    },
    {
        id: 3,
        title: "Task completed",
        message: "API Integration task was completed.",
        time: "Yesterday",
        read: true
    }
];

const loadNotificationState = (storageKey) => {
    const notifications = createDefaultNotifications();

    try {
        const storedReadIds = localStorage.getItem(storageKey);
        if (storedReadIds === null) {
            return { notifications, storageError: "" };
        }

        const readIds = JSON.parse(storedReadIds);
        if (!Array.isArray(readIds)) {
            throw new Error("Saved notification read state is invalid.");
        }

        return {
            notifications: notifications.map((notification) => ({
                ...notification,
                read: notification.read || readIds.includes(notification.id)
            })),
            storageError: ""
        };
    } catch (error) {
        console.error("Unable to load saved notification read state.", error);
        return {
            notifications,
            storageError: "Saved notification read status could not be loaded."
        };
    }
};

const Topbar = () => {
    const navigate = useNavigate();
    const savedUser =
        localStorage.getItem("user") ||
        sessionStorage.getItem("user");

    let user = null;
    try {
        user = savedUser ? JSON.parse(savedUser) : null;
    } catch {
        user = null;
    }

    const [dateRange, setDateRange] = useState("7days");
    const [notificationsOpen, setNotificationsOpen] = useState(false);
    const [profileMenuOpen, setProfileMenuOpen] = useState(false);
    const notificationsRef = useRef(null);
    const notificationsPreferenceKey = getNotificationsPreferenceKey(user);
    const notificationStorageKey =
        `taskflow-notification-read:${user?.id || user?._id || user?.email || "guest"}`;
    const [notificationState, setNotificationState] = useState(
        () => loadNotificationState(notificationStorageKey)
    );
    const [notificationsEnabled, setNotificationsEnabled] = useState(() => {
        try {
            return localStorage.getItem(notificationsPreferenceKey) !== "false";
        } catch (error) {
            console.error("Unable to load notification preference.", error);
            return true;
        }
    });
    const { notifications, storageError: notificationStorageError } =
        notificationState;

    const unreadCount = notifications.filter(
        (notification) => !notification.read
    ).length;

    const markAllAsRead = () => {
        const updatedNotifications = notifications.map((notification) => ({
            ...notification,
            read: true
        }));

        setNotificationState({
            notifications: updatedNotifications,
            storageError: ""
        });

        try {
            localStorage.setItem(
                notificationStorageKey,
                JSON.stringify(
                    updatedNotifications.map((notification) => notification.id)
                )
            );
        } catch (error) {
            console.error("Unable to save notification read state.", error);
            setNotificationState({
                notifications: updatedNotifications,
                storageError: "Read status could not be saved. It may reset after refresh."
            });
        }
    };

    useEffect(() => {
        if (!notificationsOpen) return undefined;

        const handlePointerDown = (event) => {
            if (!notificationsRef.current?.contains(event.target)) {
                setNotificationsOpen(false);
            }
        };

        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                setNotificationsOpen(false);
            }
        };

        document.addEventListener("pointerdown", handlePointerDown);
        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.removeEventListener("pointerdown", handlePointerDown);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [notificationsOpen]);

    const [theme, setTheme] = useState(() => {
        return localStorage.getItem("taskflow-theme") || "light";
    });

    useEffect(() => {
        const handleThemeChange = (event) => {
            if (event.detail === "light" || event.detail === "dark") {
                setTheme(event.detail);
            }
        };
        const handleNotificationsChange = (event) => {
            if (typeof event.detail === "boolean") {
                setNotificationsEnabled(event.detail);
                if (!event.detail) setNotificationsOpen(false);
            }
        };

        window.addEventListener(THEME_CHANGED_EVENT, handleThemeChange);
        window.addEventListener(
            NOTIFICATIONS_CHANGED_EVENT,
            handleNotificationsChange
        );

        return () => {
            window.removeEventListener(THEME_CHANGED_EVENT, handleThemeChange);
            window.removeEventListener(
                NOTIFICATIONS_CHANGED_EVENT,
                handleNotificationsChange
            );
        };
    }, []);

    useEffect(() => {
        document.documentElement.setAttribute("data-theme", theme);
        localStorage.setItem("taskflow-theme", theme);
        window.dispatchEvent(
            new CustomEvent(THEME_CHANGED_EVENT, { detail: theme })
        );
    }, [theme]);

    const toggleTheme = () => {
        setTheme((current) =>
            current === "light" ? "dark" : "light"
        );
    };

    const getInitials = (name = "") =>
        name.trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase())
            .join("") || "U";

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        sessionStorage.removeItem("token");
        sessionStorage.removeItem("user");

        navigate("/login", { replace: true });
    };

    const openProfile = () => {
        setProfileMenuOpen(false);
        navigate("/profile");
    };

    const openSettings = () => {
        setProfileMenuOpen(false);
        navigate("/settings");
    };

    return (
        <header className="topbar">
            <div className="topbar-welcome">
                <h2>Welcome, {user?.name || "User"}</h2>
                <p>Here's your workspace overview.</p>
            </div>

            <div className="topbar-actions">
                {/* NOTIFICATIONS */}
                {notificationsEnabled && (
                    <div className="topbar-notifications" ref={notificationsRef}>
                        <button
                            type="button"
                            className="topbar-notification-btn"
                            onClick={() => {
                                setNotificationsOpen((open) => !open);
                                setProfileMenuOpen(false);
                            }}
                            aria-label={`${notificationsOpen ? "Close" : "Open"} notifications`}
                            aria-haspopup="dialog"
                            aria-controls="topbar-notification-dialog"
                            aria-expanded={notificationsOpen}
                        >
                            <BellIcon />
                            {unreadCount > 0 && (
                                <span className="notification-count">
                                    {unreadCount}
                                </span>
                            )}
                        </button>

                        {notificationsOpen && (
                            <div
                                className="notification-dropdown"
                                id="topbar-notification-dialog"
                                role="dialog"
                                aria-label="Notifications"
                            >
                                <div className="notification-header">
                                    <div>
                                        <h3>Notifications</h3>
                                        <p>{unreadCount} unread messages</p>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={markAllAsRead}
                                        disabled={unreadCount === 0}
                                    >
                                        Mark all read
                                    </button>
                                </div>

                                {notificationStorageError && (
                                    <p className="notification-storage-error" role="alert">
                                        {notificationStorageError}
                                    </p>
                                )}

                                <div className="notification-list">
                                    {notifications.length === 0 ? (
                                        <p className="notification-empty">
                                            You’re all caught up.
                                        </p>
                                    ) : notifications.map((notification) => (
                                        <div
                                            key={notification.id}
                                            className={`notification-item ${
                                                !notification.read ? "unread" : ""
                                            }`}
                                        >
                                            <div className="notification-dot" />
                                            <div className="notification-content">
                                                <strong>{notification.title}</strong>
                                                <p>{notification.message}</p>
                                                <small>{notification.time}</small>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* DATE RANGE */}
                <div className="topbar-date-range">
                    <AppSelect
                        id="dashboard-date-range"
                        variant="compact"
                        showMarks={false}
                        value={dateRange}
                        ariaLabel="Select dashboard date range"
                        menuTitle="Dashboard date range"
                        onChange={setDateRange}
                        options={[
                            { value: "7days", label: "Last 7 Days" },
                            { value: "30days", label: "Last 30 Days" },
                            { value: "month", label: "This Month" },
                            { value: "year", label: "This Year" }
                        ]}
                    />
                </div>

                {/* REFRESH */}
                <button
                    type="button"
                    className="topbar-refresh-btn"
                    onClick={() => window.location.reload()}
                    title="Refresh Dashboard"
                    aria-label="Refresh Dashboard"
                >
                    <RefreshIcon />
                </button>

                {/* THEME */}
                <button
                    type="button"
                    className="topbar-theme-toggle"
                    onClick={toggleTheme}
                    aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
                    aria-pressed={theme === "dark"}
                    title={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
                >
                    <span className="topbar-theme-toggle__icon">
                        <ThemeIcon isDark={theme === "dark"} />
                    </span>
                    <small>
                        {theme === "light" ? "Dark Mode" : "Light Mode"}
                    </small>
                </button>

                {/* USER PROFILE DROPDOWN */}
                <div className="topbar-user-menu">
                    <button
                        type="button"
                        className={`topbar-profile topbar-profile-trigger ${
                            profileMenuOpen ? "is-open" : ""
                        }`}
                        onClick={() => {
                            setProfileMenuOpen((open) => !open);
                            setNotificationsOpen(false);
                        }}
                        aria-label={`Open account menu for ${user?.name || "User"}`}
                        aria-haspopup="menu"
                        aria-controls="topbar-profile-menu"
                        aria-expanded={profileMenuOpen}
                    >
                        <div className="topbar-profile__avatar">
                            {getInitials(user?.name)}
                        </div>

                        <div className="topbar-profile__info">
                            <strong>{user?.name || "User"}</strong>
                            <span>
                                {user?.role === "admin"
                                    ? "Administrator"
                                    : "Team Member"}
                            </span>
                        </div>

                        <span className="topbar-profile-chevron" aria-hidden="true" />
                    </button>

                    {profileMenuOpen && (
                        <>
                            <button
                                type="button"
                                className="topbar-menu-backdrop"
                                aria-label="Close account menu"
                                onClick={() => setProfileMenuOpen(false)}
                            />

                            <div
                                className="topbar-profile-dropdown"
                                id="topbar-profile-menu"
                                role="menu"
                            >
                                <div className="topbar-dropdown-user">
                                    <div className="topbar-profile__avatar">
                                        {getInitials(user?.name)}
                                    </div>
                                    <div>
                                        <strong>{user?.name || "User"}</strong>
                                        <span>{user?.email || ""}</span>
                                    </div>
                                </div>

                                <div className="topbar-dropdown-divider" />

                                <button
                                    type="button"
                                    className="topbar-dropdown-item"
                                    role="menuitem"
                                    onClick={openProfile}
                                >
                                    <UserIcon />
                                    <span>My Profile</span>
                                </button>

                                <button
                                    type="button"
                                    className="topbar-dropdown-item"
                                    role="menuitem"
                                    onClick={openSettings}
                                >
                                    <SettingsIcon />
                                    <span>Account Settings</span>
                                </button>

                                <div className="topbar-dropdown-divider" />

                                <button
                                    type="button"
                                    className="topbar-dropdown-item topbar-dropdown-logout"
                                    role="menuitem"
                                    onClick={handleLogout}
                                >
                                    <LogoutIcon />
                                    <span>Logout</span>
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </header>
    );
};

export default Topbar;
