
import { API_URL, getAuthToken } from "./api.js";

const getHeaders = () => {
    const token = getAuthToken();

    if (!token) {
        throw new Error(
            "Authentication token not found. Please login again."
        );
    }

    return {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
    };
};

export const getReports = async (
    startDate = "",
    endDate = "",
    projectId = ""
) => {
    const params = new URLSearchParams();

    if (startDate) params.set("startDate", startDate);
    if (endDate) params.set("endDate", endDate);
    if (projectId) params.set("projectId", projectId);

    const query = params.toString();

    const response = await fetch(
        `${API_URL}/reports${query ? `?${query}` : ""}`,
        {
            method: "GET",
            headers: getHeaders(),
        }
    );

    let data;

    try {
        data = await response.json();
    } catch {
        throw new Error("Unable to read reports from server.");
    }

    if (!response.ok) {
        throw new Error(
            data.message || "Unable to generate reports."
        );
    }

    if (!data.report) {
        throw new Error(
            "Report data is missing from server response."
        );
    }

    return data.report;
};
