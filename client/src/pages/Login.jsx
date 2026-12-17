
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import { API_URL } from "../services/api.js";

const Login = () => {
    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [rememberMe, setRememberMe] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!email.trim() || !password) {
            setError("Please enter your email and password.");
            return;
        }

        try {
            setLoading(true);

            const response = await fetch(`${API_URL}/auth/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    email: email.trim(),
                    password,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Login failed.");
            }

            // Clear old authentication data
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            sessionStorage.removeItem("token");
            sessionStorage.removeItem("user");

            // Save new authentication data
            const storage = rememberMe ? localStorage : sessionStorage;

            storage.setItem("token", data.token);
            storage.setItem("user", JSON.stringify(data.user));

            navigate("/dashboard");
        } catch (error) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthLayout
            title="Welcome back"
            description="Sign in to pick up where your team left off."
        >
            <form
                className="auth-form"
                onSubmit={handleSubmit}
                noValidate
            >
                <div className="auth-form__group">
                    <label
                        className="auth-form__label"
                        htmlFor="login-email"
                    >
                        Email Address
                    </label>

                    <input
                        className="auth-form__input"
                        id="login-email"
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
                        htmlFor="login-password"
                    >
                        Password
                    </label>

                    <div className="auth-password-wrapper">
                        <input
                            className="auth-form__input"
                            id="login-password"
                            type={showPassword ? "text" : "password"}
                            placeholder="Enter your password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            autoComplete="current-password"
                            required
                        />

                        <button
                            type="button"
                            className="auth-password-toggle"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label={
                                showPassword ? "Hide password" : "Show password"
                            }
                        >
                            {showPassword ? "Hide" : "Show"}
                        </button>
                    </div>
                </div>

                <div className="auth-form__options">
                    <label className="auth-remember">
                        <input
                            type="checkbox"
                            checked={rememberMe}
                            onChange={(e) => setRememberMe(e.target.checked)}
                        />
                        <span>Remember me</span>
                    </label>

                    <Link
                        to="/forgot-password"
                        className="auth-form__forgot-link"
                    >
                        Forgot Password?
                    </Link>
                </div>

                {error && (
                    <p className="auth-message auth-message--error">
                        {error}
                    </p>
                )}

                <button
                    className="auth-form__button"
                    type="submit"
                    disabled={loading}
                >
                    {loading ? "Signing In..." : "Sign In"}
                </button>

                <p className="auth-register-link">
                    New to TaskFlow?{" "}
                    <Link to="/register">Create a free account</Link>
                </p>
            </form>
        </AuthLayout>
    );
};

export default Login;
