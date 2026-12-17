import { useCallback, useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import WorkspaceLoader from "../components/WorkspaceLoader";
import AppSelect from "../components/AppSelect";
import performanceService from "../services/performanceService";
import { getProjects } from "../services/projectService";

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

function Performance() {
    const currentUser = getCurrentUser();
    const isAdmin = currentUser?.role === "admin";

    const [projects, setProjects] = useState([]);
    const [performance, setPerformance] = useState([]);
    const [employeeOptions, setEmployeeOptions] = useState([]);

    const [selectedProject, setSelectedProject] = useState("");
    const [selectedEmployee, setSelectedEmployee] = useState("");

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchProjects = useCallback(async () => {
        try {
            const data = await getProjects();
            setProjects(data);
        } catch (err) {
            setError(err.message || "Unable to load projects.");
        }
    }, []);

    const fetchPerformance = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            // First fetch all employees available in the selected project.
            const baseData = await performanceService.getEmployeePerformance({
                projectId: selectedProject
            });

            const availableEmployees = baseData.performance || [];
            setEmployeeOptions(
                availableEmployees.map((item) => item.employee)
            );

            let finalPerformance = availableEmployees;

            // Apply employee filter through the backend API.
            if (selectedEmployee) {
                const employeeExists = availableEmployees.some(
                    (item) => String(item.employee.id) === selectedEmployee
                );

                if (employeeExists) {
                    const filteredData = await performanceService.getEmployeePerformance({
                        projectId: selectedProject,
                        employeeId: selectedEmployee
                    });

                    finalPerformance = filteredData.performance || [];
                } else {
                    setSelectedEmployee("");
                }
            }

            setPerformance(finalPerformance);
        } catch (err) {
            setError(err.message || "Unable to load employee performance.");
            setPerformance([]);
            setEmployeeOptions([]);
        } finally {
            setLoading(false);
        }
    }, [selectedProject, selectedEmployee]);

    useEffect(() => {
        if (!isAdmin) {
            setLoading(false);
            return;
        }

        fetchProjects();
    }, [isAdmin, fetchProjects]);

    useEffect(() => {
        if (isAdmin) {
            fetchPerformance();
        }
    }, [isAdmin, fetchPerformance]);

    const handleProjectChange = (projectId) => {
        setSelectedProject(projectId);
        setSelectedEmployee("");
    };

    const handleEmployeeChange = (employeeId) => {
        setSelectedEmployee(employeeId);
    };

    const handleRefresh = () => {
        fetchPerformance();
        fetchProjects();
    };

    const totalEmployees = performance.length;

    const totalTasks = performance.reduce(
        (sum, item) => sum + item.totalTasks,
        0
    );

    const completedTasks = performance.reduce(
        (sum, item) => sum + item.completedTasks,
        0
    );

    const openTasks = performance.reduce(
        (sum, item) => sum + item.openTasks,
        0
    );

    if (!isAdmin) {
        return (
            <div className="dashboard-layout performance-layout">
                <Sidebar />
                <div className="dashboard-main">
                    <Topbar />
                    <main className="dashboard-content performance-page">
                        <div className="performance-state-card">
                            <h2>Access Restricted</h2>
                            <p>
                                Employee Performance is available to administrators only.
                            </p>
                        </div>
                    </main>
                </div>
            </div>
        );
    }

    if (loading && performance.length === 0 && !error) {
        return (
            <div className="dashboard-layout performance-layout">
                <Sidebar />
                <div className="dashboard-main">
                    <Topbar />
                    <main className="dashboard-content performance-page">
                        <WorkspaceLoader label="Loading employee performance..." />
                    </main>
                </div>
            </div>
        );
    }

    return (
        <div className="dashboard-layout performance-layout">
            <Sidebar />

            <div className="dashboard-main">
                <Topbar />

                <main className="dashboard-content performance-page">
                    <section className="dashboard-header performance-header">
                        <div>
                            <span className="performance-eyebrow">
                                TEAM INSIGHTS
                            </span>
                            <h1>Employee Performance</h1>
                            <p>
                                Track assigned tasks, completed work and team progress.
                            </p>
                        </div>

                    </section>

                    <section className="performance-filter-panel">
                        <div className="performance-filter-heading">
                            <div>
                                <h2>Performance Filters</h2>
                                <p>
                                    Filter employee performance by project or employee.
                                </p>
                            </div>
                        </div>

                        <div className="performance-filter-controls">
                            <AppSelect
                                id="performance-project"
                                label="Project"
                                className="performance-filter-field"
                                value={selectedProject}
                                onChange={handleProjectChange}
                                menuTitle="Filter by project"
                                options={[
                                    {
                                        value: "",
                                        label: "All Projects",
                                        description: "Show every project",
                                        mark: "ALL"
                                    },
                                    ...projects.map((project) => ({
                                        value: project._id,
                                        label: project.name,
                                        description: "Project"
                                    }))
                                ]}
                            />

                            <AppSelect
                                id="performance-employee"
                                label="Employee"
                                className="performance-filter-field"
                                value={selectedEmployee}
                                onChange={handleEmployeeChange}
                                menuTitle="Filter by employee"
                                options={[
                                    {
                                        value: "",
                                        label: "All Employees",
                                        description: "Show every employee",
                                        mark: "ALL"
                                    },
                                    ...employeeOptions.map((employee) => ({
                                        value: String(employee.id),
                                        label: employee.name,
                                        description: "Team member"
                                    }))
                                ]}
                            />
                        </div>
                    </section>

                    {error && (
                        <div className="performance-error">
                            <p>{error}</p>
                            <button
                                type="button"
                                onClick={handleRefresh}
                            >
                                Try Again
                            </button>
                        </div>
                    )}

                    {!error && (
                        <>
                            <section className="performance-stats-grid">
                                <article className="performance-stat-card">
                                    <span className="performance-stat-label">
                                        Total Employees
                                    </span>
                                    <strong>{totalEmployees}</strong>
                                    <span className="performance-stat-note">
                                        Team members in this view
                                    </span>
                                </article>

                                <article className="performance-stat-card">
                                    <span className="performance-stat-label">
                                        Assigned Tasks
                                    </span>
                                    <strong>{totalTasks}</strong>
                                    <span className="performance-stat-note">
                                        Tasks assigned to employees
                                    </span>
                                </article>

                                <article className="performance-stat-card">
                                    <span className="performance-stat-label">
                                        Completed Tasks
                                    </span>
                                    <strong>{completedTasks}</strong>
                                    <span className="performance-stat-note">
                                        Successfully completed
                                    </span>
                                </article>

                                <article className="performance-stat-card">
                                    <span className="performance-stat-label">
                                        Open Tasks
                                    </span>
                                    <strong>{openTasks}</strong>
                                    <span className="performance-stat-note">
                                        Pending and in progress
                                    </span>
                                </article>
                            </section>

                            <section className="performance-table-section">
                                <div className="performance-table-heading">
                                    <div>
                                        <h2>Employee Overview</h2>
                                        <p>
                                            Task allocation and completion details for each employee.
                                        </p>
                                    </div>

                                    <span className="performance-record-count">
                                        {performance.length} Employees
                                    </span>
                                </div>

                                {performance.length === 0 ? (
                                    <div className="performance-empty-state">
                                        <h3>No Performance Data Found</h3>
                                        <p>
                                            No employees or assigned tasks were found for the selected filters.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="performance-table-wrapper">
                                        <table className="performance-table">
                                            <thead>
                                                <tr>
                                                    <th>Employee</th>
                                                    <th>Assigned</th>
                                                    <th>Completed</th>
                                                    <th>Open</th>
                                                    <th>Pending</th>
                                                    <th>In Progress</th>
                                                    <th>High Priority</th>
                                                    <th>Completion</th>
                                                </tr>
                                            </thead>

                                            <tbody>
                                                {performance.map((item) => (
                                                    <tr key={item.employee.id}>
                                                        <td>
                                                            <div className="performance-employee-cell">
                                                                <span className="performance-avatar">
                                                                    {item.employee.name
                                                                        ?.charAt(0)
                                                                        ?.toUpperCase() || "E"}
                                                                </span>

                                                                <div>
                                                                    <strong>
                                                                        {item.employee.name}
                                                                    </strong>
                                                                    <span>
                                                                        {item.employee.email}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </td>

                                                        <td>{item.totalTasks}</td>
                                                        <td>
                                                            <span className="performance-number completed">
                                                                {item.completedTasks}
                                                            </span>
                                                        </td>
                                                        <td>{item.openTasks}</td>
                                                        <td>{item.pendingTasks}</td>
                                                        <td>{item.inProgressTasks}</td>
                                                        <td>
                                                            <span className="performance-number priority">
                                                                {item.highPriorityTasks}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <div className="performance-progress-cell">
                                                                <div className="performance-progress-track">
                                                                    <div
                                                                        className="performance-progress-fill"
                                                                        style={{
                                                                            width: `${item.completionPercentage}%`
                                                                        }}
                                                                    />
                                                                </div>
                                                                <strong>
                                                                    {item.completionPercentage}%
                                                                </strong>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </section>
                        </>
                    )}
                </main>
            </div>
        </div>
    );
}

export default Performance;