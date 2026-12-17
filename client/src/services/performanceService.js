
import { API_URL, getAuthToken } from "./api.js";

export const getEmployeePerformance = async (filters = {}) => {
    const token = getAuthToken();

    if (!token) {
        throw new Error(
            "Authentication token not found. Please login again."
        );
    }

    const params = new URLSearchParams();

    if (filters.projectId) {
        params.set("projectId", filters.projectId);
    }

    if (filters.employeeId) {
        params.set("employeeId", filters.employeeId);
    }

    const query = params.toString();

    const response = await fetch(
        `${API_URL}/performance${query ? `?${query}` : ""}`,
        {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`,
            },
        }
    );

    let data;

    try {
        data = await response.json();
    } catch {
        throw new Error(
            "Unable to read employee performance from server."
        );
    }

    if (!response.ok) {
        throw new Error(
            data.message || "Failed to fetch employee performance."
        );
    }

    return data;
};

const performanceService = {
    getEmployeePerformance,
};

export default performanceService;
