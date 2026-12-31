
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
    claimNotificationToasts,
    getNotifications,
    markAllNotificationsRead,
    markNotificationRead
} from "../services/notificationService.js";
import {
    MOBILE_NAVIGATION_STATE_EVENT,
    toggleMobileNavigation
} from "../utils/mobileNavigation";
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

const formatNotificationTime = (dateValue) => {
    const createdAt = new Date(dateValue);
    if (Number.isNaN(createdAt.getTime())) return "Recently";

    const elapsedSeconds = Math.max(
        0,
        Math.floor((Date.now() - createdAt.getTime()) / 1000)
    );
    const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

    if (elapsedSeconds < 60) return formatter.format(-elapsedSeconds, "second");
    if (elapsedSeconds < 3600) {
        return formatter.format(-Math.floor(elapsedSeconds / 60), "minute");
    }
    if (elapsedSeconds < 86400) {
        return formatter.format(-Math.floor(elapsedSeconds / 3600), "hour");
    }

    return formatter.format(-Math.floor(elapsedSeconds / 86400), "day");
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

    const [notificationsOpen, setNotificationsOpen] = useState(false);
    const [profileMenuOpen, setProfileMenuOpen] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [isMobileViewport, setIsMobileViewport] = useState(
        () => window.matchMedia("(max-width: 768px)").matches
    );
    const notificationsRef = useRef(null);
    const notificationButtonRef = useRef(null);
    const mobileNotificationButtonRef = useRef(null);
    const mobileNotificationDialogRef = useRef(null);
    const notificationRequestRef = useRef(false);
    const notificationsPreferenceKey = getNotificationsPreferenceKey(user);
    const [notificationState, setNotificationState] = useState({
        notifications: [],
        unreadCount: 0
    });
    const [notificationsLoading, setNotificationsLoading] = useState(true);
    const [notificationError, setNotificationError] = useState("");
    const [toastNotifications, setToastNotifications] = useState([]);
    const [notificationsEnabled, setNotificationsEnabled] = useState(() => {
        try {
            return localStorage.getItem(notificationsPreferenceKey) !== "false";
        } catch (error) {
            console.error("Unable to load notification preference.", error);
            return true;
        }
    });
    const { notifications } = notificationState;
    const unreadCount = notificationState.unreadCount;

    const loadNotifications = useCallback(async () => {
        if (notificationRequestRef.current) return;
        notificationRequestRef.current = true;

        try {
            const result = await getNotifications();
            setNotificationState({
                notifications: result.notifications || [],
                unreadCount: result.unreadCount || 0
            });
            setNotificationError("");

            if (notificationsEnabled) {
                const claimed = await claimNotificationToasts();
                if (claimed.notifications?.length) {
                    setToastNotifications((current) =>
                        [...claimed.notifications, ...current].slice(0, 3)
                    );
                }
            }
        } catch (error) {
            console.error("Unable to load notifications.", error);
            setNotificationError(error.message);
        } finally {
            setNotificationsLoading(false);
            notificationRequestRef.current = false;
        }
    }, [notificationsEnabled]);

    const markAllAsRead = async () => {
        try {
            await markAllNotificationsRead();
            const readAt = new Date().toISOString();
            setNotificationState((current) => ({
                notifications: current.notifications.map((notification) => ({
                    ...notification,
                    readAt: notification.readAt || readAt
                })),
                unreadCount: 0
            }));
            setNotificationError("");
        } catch (error) {
            console.error("Unable to mark notifications as read.", error);
            setNotificationError(error.message);
        }
    };

    const openNotification = async (notification) => {
        try {
            const result = await markNotificationRead(notification._id);
            const readAt = notification.readAt || new Date().toISOString();
            setNotificationState((current) => ({
                notifications: current.notifications.map((item) =>
                    item._id === notification._id
                        ? { ...item, readAt }
                        : item
                ),
                unreadCount: result.unreadCount
            }));
            setNotificationError("");
            setNotificationsOpen(false);
            setToastNotifications((current) =>
                current.filter((item) => item._id !== notification._id)
            );

            const path = notification.taskId
                ? `/tasks/${notification.taskId}`
                : notification.projectId
                    ? `/projects/${notification.projectId}`
                    : null;

            if (path) navigate(path);
        } catch (error) {
            console.error("Unable to open notification.", error);
            setNotificationError(error.message);
            setNotificationsOpen(true);
        }
    };

    const dismissToast = useCallback((notificationId) => {
        setToastNotifications((current) =>
            current.filter((notification) => notification._id !== notificationId)
        );
    }, []);

    useEffect(() => {
        const initialLoadTimer = window.setTimeout(loadNotifications, 0);
        const intervalId = window.setInterval(loadNotifications, 30000);

        return () => {
            window.clearTimeout(initialLoadTimer);
            window.clearInterval(intervalId);
        };
    }, [loadNotifications]);

    useEffect(() => {
        if (toastNotifications.length === 0) return undefined;

        const timers = toastNotifications.map((notification) =>
            window.setTimeout(
                () => dismissToast(notification._id),
                8000
            )
        );

        return () => timers.forEach((timer) => window.clearTimeout(timer));
    }, [dismissToast, toastNotifications]);

    useEffect(() => {
        if (!notificationsOpen) return undefined;

        const handlePointerDown = (event) => {
            if (
                !notificationsRef.current?.contains(event.target) &&
                !mobileNotificationButtonRef.current?.contains(event.target) &&
                !mobileNotificationDialogRef.current?.contains(event.target)
            ) {
                setNotificationsOpen(false);
            }
        };

        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                setNotificationsOpen(false);
                return;
            }

            if (event.key === "Tab" && isMobileViewport) {
                const dialog = mobileNotificationDialogRef.current;
                const focusableElements = dialog
                    ? Array.from(dialog.querySelectorAll("button:not(:disabled)"))
                    : [];

                if (!dialog || focusableElements.length === 0) {
                    event.preventDefault();
                    dialog?.focus();
                    return;
                }

                const first = focusableElements[0];
                const last = focusableElements[focusableElements.length - 1];

                if (
                    event.shiftKey &&
                    (document.activeElement === first ||
                        document.activeElement === dialog)
                ) {
                    event.preventDefault();
                    last.focus();
                } else if (
                    !event.shiftKey &&
                    (document.activeElement === last ||
                        document.activeElement === dialog)
                ) {
                    event.preventDefault();
                    first.focus();
                }
            }
        };

        document.addEventListener("pointerdown", handlePointerDown);
        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.removeEventListener("pointerdown", handlePointerDown);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [isMobileViewport, notificationsOpen]);

    useEffect(() => {
        if (!notificationsOpen || !isMobileViewport) return undefined;

        const notificationTrigger = isMobileViewport
            ? mobileNotificationButtonRef.current
            : notificationButtonRef.current;
        const previousFocus = document.activeElement;
        mobileNotificationDialogRef.current?.focus();

        return () => {
            if (notificationTrigger?.isConnected) {
                notificationTrigger.focus();
            } else {
                previousFocus?.focus?.();
            }
        };
    }, [isMobileViewport, notificationsOpen]);

    useEffect(() => {
        const mediaQuery = window.matchMedia("(max-width: 768px)");
        const handleViewportChange = () => setIsMobileViewport(mediaQuery.matches);

        mediaQuery.addEventListener("change", handleViewportChange);
        return () =>
            mediaQuery.removeEventListener("change", handleViewportChange);
    }, []);

    useEffect(() => {
        if (!notificationsOpen || !isMobileViewport) return undefined;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        return () => {
            document.body.style.overflow = previousOverflow;
        };
    }, [isMobileViewport, notificationsOpen]);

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
        const handleMobileNavigationState = (event) => {
            setMobileMenuOpen(event.detail === true);
        };

        window.addEventListener(THEME_CHANGED_EVENT, handleThemeChange);
        window.addEventListener(
            MOBILE_NAVIGATION_STATE_EVENT,
            handleMobileNavigationState
        );
        window.addEventListener(
            NOTIFICATIONS_CHANGED_EVENT,
            handleNotificationsChange
        );

        return () => {
            window.removeEventListener(THEME_CHANGED_EVENT, handleThemeChange);
            window.removeEventListener(
                MOBILE_NAVIGATION_STATE_EVENT,
                handleMobileNavigationState
            );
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

    const notificationDialogContent = (
        <>
            <div className="notification-header">
                <div>
                    <h3>Notifications</h3>
                    <p>{unreadCount} unread notifications</p>
                </div>

                <button
                    type="button"
                    onClick={markAllAsRead}
                    disabled={unreadCount === 0}
                >
                    Mark all read
                </button>
            </div>

            {notificationError && (
                <div className="notification-storage-error" role="alert">
                    <p>{notificationError}</p>
                    <button type="button" onClick={loadNotifications}>
                        Try again
                    </button>
                </div>
            )}

            <div className="notification-list">
                {notificationsLoading ? (
                    <p className="notification-empty">
                        Loading your notifications...
                    </p>
                ) : notifications.length === 0 ? (
                    <p className="notification-empty">You’re all caught up.</p>
                ) : notifications.map((notification) => (
                    <button
                        type="button"
                        key={notification._id}
                        className={`notification-item ${
                            !notification.readAt ? "unread" : ""
                        }`}
                        onClick={() => openNotification(notification)}
                        aria-label={`${notification.title}: ${notification.message}`}
                    >
                        <div className="notification-dot" />
                        <div className="notification-content">
                            <strong>{notification.title}</strong>
                            <p>{notification.message}</p>
                            <small>
                                {formatNotificationTime(notification.createdAt)}
                            </small>
                        </div>
                    </button>
                ))}
            </div>
        </>
    );

    return (
        <>
        <header className="topbar">
            <div className="mobile-topbar-brand">
                <div className="mobile-topbar-brand__identity">
                    <span className="mobile-topbar-brand__logo" aria-hidden="true">T</span>
                    <span className="mobile-topbar-brand__copy">
                        <strong>TaskFlow</strong>
                        <small>Workspace overview</small>
                    </span>
                </div>
                <div className="mobile-topbar-brand__actions">
                    {notificationsEnabled && (
                        <button
                            ref={mobileNotificationButtonRef}
                            type="button"
                            className="topbar-notification-btn mobile-topbar-notification-btn"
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
                                <span className="notification-count">{unreadCount}</span>
                            )}
                        </button>
                    )}
                    <button
                        type="button"
                        className={`mobile-menu-toggle${mobileMenuOpen ? " is-open" : ""}`}
                        onClick={toggleMobileNavigation}
                        aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
                        aria-controls="workspace-navigation"
                        aria-expanded={mobileMenuOpen}
                    >
                        <span />
                        <span />
                        <span />
                    </button>
                </div>
            </div>

            <div className="topbar-welcome">
                <div className="topbar-welcome__copy">
                    <h2>Welcome, {user?.name || "User"}</h2>
                    <p>Here's your workspace overview.</p>
                </div>
            </div>

            <div className="topbar-actions">
                {/* NOTIFICATIONS */}
                {notificationsEnabled && (
                    <div className="topbar-notifications" ref={notificationsRef}>
                        <button
                            ref={notificationButtonRef}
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

                        {notificationsOpen && !isMobileViewport && (
                            <div
                                className="notification-dropdown"
                                id="topbar-notification-dialog"
                                role="dialog"
                                aria-label="Notifications"
                            >
                                {notificationDialogContent}
                            </div>
                        )}
                    </div>
                )}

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
        {notificationsOpen && isMobileViewport && typeof document !== "undefined" &&
            createPortal(
                <>
                    <button
                        type="button"
                        className="mobile-notification-backdrop"
                        aria-label="Close notifications"
                        onClick={() => setNotificationsOpen(false)}
                    />
                    <div
                        ref={mobileNotificationDialogRef}
                        className="notification-dropdown notification-dropdown--mobile"
                        id="topbar-notification-dialog"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Notifications"
                        tabIndex={-1}
                    >
                        {notificationDialogContent}
                    </div>
                </>,
                document.body
            )}
        {toastNotifications.length > 0 && typeof document !== "undefined" &&
            createPortal(
                <div
                    className="notification-toast-stack"
                    role="region"
                    aria-label="New notifications"
                    aria-live="polite"
                >
                    {toastNotifications.map((notification) => (
                        <article
                            className="notification-toast"
                            key={notification._id}
                        >
                            <button
                                type="button"
                                className="notification-toast__body"
                                onClick={() => openNotification(notification)}
                            >
                                <span className="notification-toast__icon">
                                    <BellIcon />
                                </span>
                                <span className="notification-toast__copy">
                                    <strong>{notification.title}</strong>
                                    <span>{notification.message}</span>
                                    <small>
                                        {formatNotificationTime(notification.createdAt)} · View details
                                    </small>
                                </span>
                            </button>
                            <button
                                type="button"
                                className="notification-toast__close"
                                onClick={() => dismissToast(notification._id)}
                                aria-label="Dismiss notification"
                            >
                                <span aria-hidden="true">×</span>
                            </button>
                        </article>
                    ))}
                </div>,
                document.body
            )}
        </>
    );
};

export default Topbar;
