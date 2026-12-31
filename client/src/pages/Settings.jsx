import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import {
    getNotificationsPreferenceKey,
    NOTIFICATIONS_CHANGED_EVENT,
    THEME_CHANGED_EVENT
} from "../utils/preferences";

const getCurrentUser = () => {
    try {
        return (
            JSON.parse(localStorage.getItem("user") || "null") ||
            JSON.parse(sessionStorage.getItem("user") || "null")
        );
    } catch {
        return null;
    }
};

const getInitialTheme = () => {
    try {
        return localStorage.getItem("taskflow-theme") === "dark"
            ? "dark"
            : "light";
    } catch {
        return "light";
    }
};

const getInitialNotificationsEnabled = (preferenceKey) => {
    try {
        return localStorage.getItem(preferenceKey) !== "false";
    } catch {
        return true;
    }
};

const Settings = () => {
    const user = getCurrentUser();
    const notificationsPreferenceKey = getNotificationsPreferenceKey(user);
    const [theme, setTheme] = useState(getInitialTheme);
    const [notificationsEnabled, setNotificationsEnabled] = useState(
        () => getInitialNotificationsEnabled(notificationsPreferenceKey)
    );
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    useEffect(() => {
        const syncTheme = (event) => {
            const nextTheme = event?.detail;
            if (nextTheme === "light" || nextTheme === "dark") {
                setTheme(nextTheme);
            }
        };
        const syncStoredTheme = (event) => {
            if (event.key === "taskflow-theme") {
                setTheme(event.newValue === "dark" ? "dark" : "light");
            }
        };

        window.addEventListener(THEME_CHANGED_EVENT, syncTheme);
        window.addEventListener("storage", syncStoredTheme);
        return () => {
            window.removeEventListener(THEME_CHANGED_EVENT, syncTheme);
            window.removeEventListener("storage", syncStoredTheme);
        };
    }, []);

    const handleThemeChange = (nextTheme) => {
        try {
            localStorage.setItem("taskflow-theme", nextTheme);
            document.documentElement.setAttribute("data-theme", nextTheme);
            setTheme(nextTheme);
            setError("");
            setSuccess("Appearance preference saved.");
            window.dispatchEvent(
                new CustomEvent(THEME_CHANGED_EVENT, { detail: nextTheme })
            );
        } catch {
            setError("Could not save your appearance preference.");
            setSuccess("");
        }
    };

    const handleNotificationsChange = (enabled) => {
        try {
            localStorage.setItem(
                notificationsPreferenceKey,
                String(enabled)
            );
            setNotificationsEnabled(enabled);
            setError("");
            setSuccess("Notification preference saved.");
            window.dispatchEvent(
                new CustomEvent(NOTIFICATIONS_CHANGED_EVENT, {
                    detail: enabled
                })
            );
        } catch {
            setError("Could not save your notification preference.");
            setSuccess("");
        }
    };

    return (
        <div className="dashboard-layout">
            <Sidebar />

            <div className="dashboard-main">
                <Topbar />

                <main className="dashboard-content settings-page">
                    <section className="dashboard-header settings-page-header">
                        <div>
                            <span className="settings-eyebrow">
                                WORKSPACE PREFERENCES
                            </span>
                            <h1>Settings</h1>
                            <p>
                                Personalize your TaskFlow experience and account preferences.
                            </p>
                        </div>
                    </section>

                    {error && (
                        <div className="settings-feedback settings-feedback--error" role="alert">
                            {error}
                        </div>
                    )}
                    {success && (
                        <div className="settings-feedback settings-feedback--success" role="status">
                            {success}
                        </div>
                    )}

                    <div className="settings-grid">
                        <section className="settings-card">
                            <div className="settings-card-heading">
                                <span className="settings-card-icon" aria-hidden="true">
                                    Aa
                                </span>
                                <div>
                                    <h2>Appearance</h2>
                                    <p>Choose the theme used across your workspace.</p>
                                </div>
                            </div>

                            <div className="settings-theme-options" role="group" aria-label="Color theme">
                                {["light", "dark"].map((option) => (
                                    <button
                                        key={option}
                                        type="button"
                                        className={`settings-theme-option ${
                                            theme === option ? "is-selected" : ""
                                        }`}
                                        onClick={() => handleThemeChange(option)}
                                        aria-pressed={theme === option}
                                    >
                                        <span
                                            className={`settings-theme-preview settings-theme-preview--${option}`}
                                            aria-hidden="true"
                                        >
                                            <span />
                                            <span />
                                        </span>
                                        <span className="settings-theme-option-copy">
                                            <strong>
                                                {option === "light" ? "Light" : "Dark"}
                                            </strong>
                                            <small>
                                                {option === "light"
                                                    ? "Bright and clear"
                                                    : "Comfortable in low light"}
                                            </small>
                                        </span>
                                        <span className="settings-theme-check" aria-hidden="true" />
                                    </button>
                                ))}
                            </div>
                        </section>

                        <section className="settings-card">
                            <div className="settings-card-heading">
                                <span className="settings-card-icon" aria-hidden="true">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                        strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M18 8a6 6 0 0 0-12 0c0 7-2 7-2 9h16c0-2-2-2-2-9Zm-8 12h4" />
                                    </svg>
                                </span>
                                <div>
                                    <h2>Notifications</h2>
                                    <p>Control the notification bell in the top bar.</p>
                                </div>
                            </div>

                            <div className="settings-toggle-row">
                                <div>
                                    <strong>In-app notifications</strong>
                                    <p>
                                        {notificationsEnabled
                                            ? "The notification bell and unread count are visible."
                                            : "The notification bell is hidden until you turn this back on."}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    className={`settings-switch ${
                                        notificationsEnabled ? "is-on" : ""
                                    }`}
                                    role="switch"
                                    aria-checked={notificationsEnabled}
                                    aria-label="Enable in-app notifications"
                                    onClick={() =>
                                        handleNotificationsChange(!notificationsEnabled)
                                    }
                                >
                                    <span />
                                </button>
                            </div>
                        </section>

                        <section className="settings-card settings-account-card">
                            <div className="settings-card-heading">
                                <span className="settings-card-icon" aria-hidden="true">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                        strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                        <circle cx="12" cy="8" r="4" />
                                        <path d="M4 21a8 8 0 0 1 16 0" />
                                    </svg>
                                </span>
                                <div>
                                    <h2>Account</h2>
                                    <p>Manage your personal information and security.</p>
                                </div>
                            </div>

                            <div className="settings-account-details">
                                <div>
                                    <span>Name</span>
                                    <strong>{user?.name || "User"}</strong>
                                </div>
                                <div>
                                    <span>Email</span>
                                    <strong>{user?.email || "Not available"}</strong>
                                </div>
                                <div>
                                    <span>Role</span>
                                    <strong>
                                        {user?.role === "admin" ? "Administrator" : "Team Member"}
                                    </strong>
                                </div>
                            </div>

                            <div className="settings-account-actions">
                                <Link
                                    to="/profile"
                                    state={{ editProfile: true }}
                                    className="settings-link"
                                >
                                    Edit profile
                                </Link>
                                <Link to="/forgot-password" className="settings-link settings-link--secondary">
                                    Reset password
                                </Link>
                            </div>
                        </section>
                    </div>
                </main>
            </div>
        </div>
    );
};

export default Settings;
