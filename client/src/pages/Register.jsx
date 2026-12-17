
import { useState } from "react";
import { Link } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import { API_URL } from "../services/api.js";

const Register = () => {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setSuccess("");

        if (!name.trim() || !email.trim() || !password || !confirmPassword) {
            setError("Please fill in all fields.");
            return;
        }

        if (password.length < 8) {
            setError("Password must be at least 8 characters long.");
            return;
        }

        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        try {
            setLoading(true);

            const response = await fetch(`${API_URL}/auth/register`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    name: name.trim(),
                    email: email.trim().toLowerCase(),
                    password,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Registration failed.");
            }

            setSuccess(
                "Your account has been created successfully. You can now sign in."
            );

            setName("");
            setEmail("");
            setPassword("");
            setConfirmPassword("");
        } catch (error) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthLayout
            title="Create your account"
            description="Give your team one clear place to plan, track, and celebrate great work."
            icon="register"
        >
            <form
                className="auth-form auth-form--register"
                onSubmit={handleSubmit}
                noValidate
            >
                <div className="auth-form__group">
                    <label
                        className="auth-form__label"
                        htmlFor="register-name"
                    >
                        Full Name
                    </label>

                    <input
                        className="auth-form__input"
                        id="register-name"
                        type="text"
                        placeholder="Enter your full name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        autoComplete="name"
                        required
                    />
                </div>

                <div className="auth-form__group">
                    <label
                        className="auth-form__label"
                        htmlFor="register-email"
                    >
                        Email Address
                    </label>

                    <input
                        className="auth-form__input"
                        id="register-email"
                        type="email"
                        placeholder="Enter your email address"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        autoComplete="email"
                        required
                    />
                </div>

                <div className="auth-form__group">
                    <label
                        className="auth-form__label"
                        htmlFor="register-password"
                    >
                        Password
                    </label>

                    <div className="auth-password-wrapper">
                        <input
                            className="auth-form__input"
                            id="register-password"
                            type={showPassword ? "text" : "password"}
                            placeholder="At least 8 characters"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            autoComplete="new-password"
                            required
                        />

                        <button
                            type="button"
                            className="auth-password-toggle"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label={showPassword ? "Hide password" : "Show password"}
                        >
                            {showPassword ? "Hide" : "Show"}
                        </button>
                    </div>
                </div>

                <div className="auth-form__group">
                    <label
                        className="auth-form__label"
                        htmlFor="register-confirm-password"
                    >
                        Confirm Password
                    </label>

                    <div className="auth-password-wrapper">
                        <input
                            className="auth-form__input"
                            id="register-confirm-password"
                            type={showConfirmPassword ? "text" : "password"}
                            placeholder="Re-enter your password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            autoComplete="new-password"
                            required
                        />

                        <button
                            type="button"
                            className="auth-password-toggle"
                            onClick={() =>
                                setShowConfirmPassword(!showConfirmPassword)
                            }
                            aria-label={
                                showConfirmPassword ? "Hide password" : "Show password"
                            }
                        >
                            {showConfirmPassword ? "Hide" : "Show"}
                        </button>
                    </div>
                </div>

                {error && (
                    <p className="auth-message auth-message--error">
                        {error}
                    </p>
                )}

                {success && (
                    <p className="auth-message auth-message--success">
                        {success}
                    </p>
                )}

                <button
                    className="auth-form__button"
                    type="submit"
                    disabled={loading}
                >
                    {loading ? "Creating Account..." : "Create Account"}
                </button>

                <p className="auth-register-link">
                    Already part of TaskFlow?{" "}
                    <Link to="/login">Sign In</Link>
                </p>
            </form>
        </AuthLayout>
    );
};

export default Register;
