
import { useState } from "react";
import { Link } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import { API_URL } from "../services/api.js";

const ForgotPassword = () => {
    const [email, setEmail] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();

        setMessage("");
        setError("");

        if (!email.trim()) {
            setError("Please enter your email address.");
            return;
        }

        try {
            setLoading(true);

            const response = await fetch(
                `${API_URL}/auth/forgot-password`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        email: email.trim(),
                    }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Something went wrong.");
            }

            setMessage(data.message);
            setEmail("");
        } catch (error) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthLayout
            title="Forgot password?"
            description="It happens. Share your email and we'll send you a secure link to get back in."
            icon="email"
        >
            <form
                className="auth-form"
                onSubmit={handleSubmit}
                noValidate
            >
                <div className="auth-form__group">
                    <label
                        className="auth-form__label"
                        htmlFor="email"
                    >
                        Email Address
                    </label>

                    <input
                        className="auth-form__input"
                        id="email"
                        type="email"
                        placeholder="Enter your email address"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        autoComplete="email"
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
                    {loading ? "Sending..." : "Send Reset Link"}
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

export default ForgotPassword;
