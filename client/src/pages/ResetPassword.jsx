
import { useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import { API_URL } from "../services/api.js";

const ResetPassword = () => {
    const { token } = useParams();
    const navigate = useNavigate();

    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();

        setMessage("");
        setError("");

        if (!password || !confirmPassword) {
            setError("Please fill in both password fields.");
            return;
        }

        if (password.length < 8) {
            setError("Password must be at least 8 characters.");
            return;
        }

        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        try {
            setLoading(true);

            const response = await fetch(
                `${API_URL}/auth/reset-password/${encodeURIComponent(token)}`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        password,
                        confirmPassword,
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Password reset failed.");
            }

            setMessage(data.message);
            setPassword("");
            setConfirmPassword("");

            setTimeout(() => {
                navigate("/login");
            }, 2500);
        } catch (error) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthLayout
            title="Create a new password"
            description="Choose a strong password with at least 8 characters to secure your account."
            icon="key"
        >
            <form
                className="auth-form"
                onSubmit={handleSubmit}
                noValidate
            >
                <div className="auth-form__group">
                    <label
                        className="auth-form__label"
                        htmlFor="password"
                    >
                        New Password
                    </label>

                    <input
                        className="auth-form__input"
                        id="password"
                        type="password"
                        placeholder="Enter new password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete="new-password"
                        required
                    />
                </div>

                <div className="auth-form__group">
                    <label
                        className="auth-form__label"
                        htmlFor="confirmPassword"
                    >
                        Confirm New Password
                    </label>

                    <input
                        className="auth-form__input"
                        id="confirmPassword"
                        type="password"
                        placeholder="Confirm new password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        autoComplete="new-password"
                        required
                    />
                </div>

                {error && (
                    <p className="auth-message auth-message--error">
                        {error}
                    </p>
                )}

                {message && (
                    <p className="auth-message auth-message--success">
                        {message}
                    </p>
                )}

                <button
                    className="auth-form__button"
                    type="submit"
                    disabled={loading}
                >
                    {loading ? "Resetting..." : "Reset Password"}
                </button>
            </form>

            <Link
                to="/login"
                className="auth-card__back-link"
            >
                <span aria-hidden="true">←</span> Back to sign in
            </Link>
        </AuthLayout>
    );
};

export default ResetPassword;
