
import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import WorkspaceLoader from "../components/WorkspaceLoader";
import {
    getMyProfile,
    updateMyProfile
} from "../services/userService";

const Profile = () => {
    const location = useLocation();
    const [profile, setProfile] = useState(null);
    const [formData, setFormData] = useState({
        name: "",
        email: ""
    });

    const [isEditing, setIsEditing] = useState(
        () => Boolean(location.state?.editProfile)
    );
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const nameInputRef = useRef(null);

    const fetchProfile = async () => {
        try {
            setLoading(true);
            setError("");

            const data = await getMyProfile();

            setProfile(data);
            setFormData({
                name: data.name || "",
                email: data.email || ""
            });
        } catch (err) {
            setError(err.message || "Unable to load profile.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProfile();
    }, []);

    useEffect(() => {
        if (!isEditing || loading) return undefined;

        const frameId = window.requestAnimationFrame(() => {
            nameInputRef.current?.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });
            nameInputRef.current?.focus({ preventScroll: true });
        });

        return () => window.cancelAnimationFrame(frameId);
    }, [isEditing, loading]);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleEdit = () => {
        setSuccess("");
        setError("");
        setFormData({
            name: profile.name || "",
            email: profile.email || ""
        });
        setIsEditing(true);
    };

    const handleCancel = () => {
        setFormData({
            name: profile.name || "",
            email: profile.email || ""
        });
        setIsEditing(false);
        setError("");
        setSuccess("");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const updatedUser = await updateMyProfile({
                name: formData.name.trim(),
                email: formData.email.trim()
            });

            setProfile((previous) => ({
                ...previous,
                ...updatedUser
            }));

            setFormData({
                name: updatedUser.name,
                email: updatedUser.email
            });

            // Update stored user information
            ["localStorage", "sessionStorage"].forEach((storageName) => {
                const storage = window[storageName];
                const storedUser = storage.getItem("user");

                if (storedUser) {
                    try {
                        const user = JSON.parse(storedUser);
                        storage.setItem(
                            "user",
                            JSON.stringify({
                                ...user,
                                name: updatedUser.name,
                                email: updatedUser.email
                            })
                        );
                    } catch {
                        // Ignore invalid stored user data
                    }
                }
            });

            setIsEditing(false);
            setSuccess("Your profile has been updated successfully.");
        } catch (err) {
            setError(err.message || "Unable to update profile.");
        } finally {
            setSaving(false);
        }
    };

    const getInitials = (name = "") =>
        name
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase())
            .join("") || "U";

    const formatDate = (date) => {
        if (!date) return "Not available";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "long",
            year: "numeric"
        });
    };

    return (
        <div className="dashboard-layout">
            <Sidebar />

            <div className="dashboard-main">
                <Topbar />

                <main className="dashboard-content profile-page">
                    <div className="profile-page-header">
                        <div>
                            <span className="profile-eyebrow">
                                ACCOUNT MANAGEMENT
                            </span>
                            <h1>My Profile</h1>
                            <p>
                                Manage your personal information and account details.
                            </p>
                        </div>

                        {profile && !isEditing && (
                            <button
                                className="profile-edit-btn"
                                onClick={handleEdit}
                            >
                                <span>✎</span>
                                Edit Profile
                            </button>
                        )}
                    </div>

                    {error && (
                        <div className="profile-alert profile-alert-error">
                            {error}
                        </div>
                    )}

                    {success && (
                        <div className="profile-alert profile-alert-success">
                            {success}
                        </div>
                    )}

                    {loading ? (
                        <WorkspaceLoader label="Loading your profile..." />
                    ) : profile && (
                        <div className="profile-content">
                            <section className="profile-hero-card">
                                <div className="profile-avatar">
                                    {getInitials(profile.name)}
                                </div>

                                <div className="profile-hero-info">
                                    <h2>{profile.name}</h2>
                                    <p>{profile.email}</p>
                                    <span className="profile-role-badge">
                                        {profile.role === "admin"
                                            ? "Administrator"
                                            : "Team Member"}
                                    </span>
                                </div>

                                <div className="profile-account-status">
                                    <span className="profile-status-dot" />
                                    Active Account
                                </div>
                            </section>

                            <section className="profile-details-card">
                                <div className="profile-section-heading">
                                    <div>
                                        <h3>Personal Information</h3>
                                        <p>
                                            Your basic account information.
                                        </p>
                                    </div>
                                </div>

                                <form onSubmit={handleSubmit}>
                                    <div className="profile-form-grid">
                                        <div className="profile-field">
                                            <label htmlFor="profile-name">
                                                Full Name
                                            </label>

                                            <input
                                                id="profile-name"
                                                ref={nameInputRef}
                                                name="name"
                                                type="text"
                                                value={formData.name}
                                                onChange={handleChange}
                                                disabled={!isEditing || saving}
                                                required
                                                maxLength={80}
                                            />
                                        </div>

                                        <div className="profile-field">
                                            <label htmlFor="profile-email">
                                                Email Address
                                            </label>

                                            <input
                                                id="profile-email"
                                                name="email"
                                                type="email"
                                                value={formData.email}
                                                onChange={handleChange}
                                                disabled={!isEditing || saving}
                                                required
                                            />
                                        </div>

                                        <div className="profile-field">
                                            <label>Account Role</label>
                                            <input
                                                type="text"
                                                value={
                                                    profile.role === "admin"
                                                        ? "Administrator"
                                                        : "Team Member"
                                                }
                                                disabled
                                            />
                                        </div>

                                        <div className="profile-field">
                                            <label>Member Since</label>
                                            <input
                                                type="text"
                                                value={formatDate(profile.createdAt)}
                                                disabled
                                            />
                                        </div>
                                    </div>

                                    {isEditing && (
                                        <div className="profile-form-actions">
                                            <button
                                                type="button"
                                                className="profile-cancel-btn"
                                                onClick={handleCancel}
                                                disabled={saving}
                                            >
                                                Cancel
                                            </button>

                                            <button
                                                type="submit"
                                                className="profile-save-btn"
                                                disabled={saving}
                                            >
                                                {saving
                                                    ? "Saving..."
                                                    : "Save Changes"}
                                            </button>
                                        </div>
                                    )}
                                </form>
                            </section>

                            <section className="profile-security-card">
                                <div>
                                    <h3>Account Security</h3>
                                    <p>
                                        Need to change your password? Use the
                                        secure password reset process.
                                    </p>
                                </div>

                                <a href="/forgot-password">
                                    Reset Password →
                                </a>
                            </section>
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
};

export default Profile;
