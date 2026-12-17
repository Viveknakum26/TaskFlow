
import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import WorkspaceLoader from "./WorkspaceLoader";
import { API_URL, getAuthToken } from "../services/api.js";

const ProtectedRoute = () => {
    const [checking, setChecking] = useState(true);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        const verifyToken = async () => {
            const token = getAuthToken();

            if (!token) {
                setIsAuthenticated(false);
                setChecking(false);
                return;
            }

            try {
                const response = await fetch(`${API_URL}/auth/me`, {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });

                if (response.status === 401) {
                    localStorage.removeItem("token");
                    localStorage.removeItem("user");
                    sessionStorage.removeItem("token");
                    sessionStorage.removeItem("user");

                    setIsAuthenticated(false);
                    return;
                }

                if (!response.ok) {
                    throw new Error("Unable to verify authentication");
                }

                const data = await response.json();

                const storage = localStorage.getItem("token")
                    ? localStorage
                    : sessionStorage;

                storage.setItem("user", JSON.stringify(data.user));

                setIsAuthenticated(true);
            } catch (error) {
                console.error("Token Verification Error:", error);
                setError(error.message);
            } finally {
                setChecking(false);
            }
        };

        verifyToken();
    }, []);

    if (checking) {
        return (
            <div className="auth-loading">
                <WorkspaceLoader label="Verifying your session..." />
            </div>
        );
    }

    if (error) {
        return (
            <div className="auth-loading">
                <p>{error}</p>
                <button onClick={() => window.location.reload()}>
                    Try Again
                </button>
            </div>
        );
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    return <Outlet />;
};

export default ProtectedRoute;
