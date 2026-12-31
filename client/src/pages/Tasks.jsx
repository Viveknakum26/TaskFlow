
import { useCallback, useEffect, useState } from "react";

import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import WorkspaceLoader from "../components/WorkspaceLoader";
import AppSelect from "../components/AppSelect";
import TaskAssigneePicker from "../components/TaskAssigneePicker";
import { Link } from "react-router-dom";

import {
    getTasks,
    createTask
} from "../services/taskService";

import {
    getProjects,
    getProjectById
} from "../services/projectService";
import {
    getTaskAssigneeNames
} from "../utils/taskAssignees";

const getSavedUser = () => {
    try {
        const savedUser =
            localStorage.getItem("user") ||
            sessionStorage.getItem("user");

        return savedUser ? JSON.parse(savedUser) : null;
    } catch {
        return null;
    }
};

const getId = (value) => {
    if (!value) return "";

    return String(value._id || value.id || value);
};

const Tasks = () => {
    const [tasks, setTasks] = useState([]);
    const [projects, setProjects] = useState([]);
    const [projectMembers, setProjectMembers] = useState([]);

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [showForm, setShowForm] = useState(false);
    const currentUser = getSavedUser();
    const currentUserId = getId(currentUser);
    const managedProjects =
        currentUser?.role === "admin"
            ? projects
            : projects.filter(
                (project) =>
                    getId(project.projectManagerId) === currentUserId
            );
    const creatableProjects = managedProjects.filter(
        (project) => project.status !== "completed"
    );
    const canCreateTasks = creatableProjects.length > 0;
    const hasOnlyCompletedProjects =
        managedProjects.length > 0 && creatableProjects.length === 0;

    // Search and Filters
    const [filters, setFilters] = useState({
        search: "",
        status: "",
        priority: "",
        sortBy: "createdAt",
        sortOrder: "desc"
    });

    // Create Task Form
    const [formData, setFormData] = useState({
        projectId: "",
        title: "",
        description: "",
        assignedTo: [],
        priority: "medium",
        dueDate: ""
    });

    // Fetch Projects
    const fetchProjects = async () => {
        try {
            const data = await getProjects();
            const projectList = Array.isArray(data)
                ? data
                : data.projects || [];
            const activeAllowedProjects =
                currentUser?.role === "admin"
                    ? projectList.filter((project) => project.status !== "completed")
                    : projectList.filter(
                        (project) =>
                            getId(project.projectManagerId) === currentUserId &&
                            project.status !== "completed"
                    );

            setProjects(projectList);

            if (activeAllowedProjects.length > 0) {
                setFormData((previous) => ({
                    ...previous,
                    projectId: activeAllowedProjects.some(
                        (project) => project._id === previous.projectId
                    )
                        ? previous.projectId
                        : activeAllowedProjects[0]._id
                }));
            } else {
                setFormData((previous) => ({
                    ...previous,
                    projectId: ""
                }));
            }
        } catch (error) {
            setError(error.message);
        }
    };

    // Fetch Tasks
    const fetchTasks = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const data = await getTasks(filters);

            setTasks(Array.isArray(data) ? data : []);
        } catch (error) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    }, [filters]);

    useEffect(() => {
        fetchProjects();
    }, []);

    useEffect(() => {
        fetchTasks();
    }, [fetchTasks]);

    // Fetch Members of Selected Project
    useEffect(() => {
        const fetchProjectMembers = async () => {
            if (!formData.projectId) {
                setProjectMembers([]);
                return;
            }

            try {
                const data = await getProjectById(formData.projectId);
                const project = data.project || data;

                const members = [
                    ...(project.projectManagerId
                        ? [project.projectManagerId]
                        : []),
                    ...(project.memberIds || [])
                ];

                setProjectMembers(members);
            } catch (error) {
                setProjectMembers([]);
                console.error("Fetch Project Members Error:", error);
            }
        };

        fetchProjectMembers();
    }, [formData.projectId]);

    // Handle Form Changes
    const handleFormValueChange = (name, value) => {
        setFormData((previous) => {
            const next = {
                ...previous,
                [name]: value
            };

            if (name === "projectId") {
                next.assignedTo = [];
            }

            return next;
        });
    };

    const handleChange = (event) => {
        handleFormValueChange(event.target.name, event.target.value);
    };

    const handleAssigneeChange = (assignedTo) => {
        setFormData((previous) => ({
            ...previous,
            assignedTo
        }));
    };

    // Handle Filter Changes
    const handleFilterValueChange = (name, value) => {
        setFilters((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const handleFilterChange = (event) => {
        handleFilterValueChange(event.target.name, event.target.value);
    };

    // Create Task
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.projectId) {
            setError("Please select a project before creating a task.");
            return;
        }

        if (!creatableProjects.some((project) => getId(project) === formData.projectId)) {
            setError("Reopen the completed project before creating a task.");
            return;
        }

        try {
            setSubmitting(true);
            setError("");
            setSuccess("");

            const taskData = {
                ...formData,
                dueDate: formData.dueDate || null
            };

            await createTask(taskData);

            setFormData((previous) => ({
                ...previous,
                title: "",
                description: "",
                assignedTo: [],
                priority: "medium",
                dueDate: ""
            }));

            setShowForm(false);
            setSuccess("Task created successfully!");

            await fetchTasks();
        } catch (error) {
            setError(error.message);
        } finally {
            setSubmitting(false);
        }
    };

    // Reset Filters
    const resetFilters = () => {
        setFilters({
            search: "",
            status: "",
            priority: "",
            sortBy: "createdAt",
            sortOrder: "desc"
        });
    };

    return (
        <div className="dashboard-layout">
            <Sidebar />

            <div className="dashboard-main">
                <Topbar />

                <main className="dashboard-content tasks-page">

                    {/* Page Header */}
                    <section className="dashboard-header tasks-header">
                        <div>
                            <span className="task-page-eyebrow">
                                WORK MANAGEMENT
                            </span>

                            <h1>My Tasks</h1>

                            <p>
                                Track tasks across your workspace.
                            </p>
                        </div>

                        {canCreateTasks && (
                            <button
                                type="button"
                                onClick={() => {
                                    setShowForm(!showForm);
                                    setError("");
                                    setSuccess("");
                                }}
                            >
                                {showForm ? "Cancel" : "+ Create Task"}
                            </button>
                        )}
                    </section>

                    {hasOnlyCompletedProjects && (
                        <div className="task-alert task-alert-info" role="status">
                            All projects you manage are completed. Reopen a project to create new tasks.
                        </div>
                    )}

                    {/* Messages */}
                    {error && (
                        <div className="task-alert task-alert-error">
                            {error}
                        </div>
                    )}

                    {success && (
                        <div className="task-alert task-alert-success">
                            {success}
                        </div>
                    )}

                    {/* Create Task Form */}
                    {canCreateTasks && showForm && (
                        <section className="task-form-card">
                            <div className="task-section-heading">
                                <div>
                                    <span className="task-page-eyebrow">
                                        NEW WORK ITEM
                                    </span>

                                    <h2>Create New Task</h2>
                                </div>
                            </div>

                            <form
                                className="task-create-form"
                                onSubmit={handleSubmit}
                            >
                                <div className="task-form-grid">

                                    {/* Project */}
                                    <AppSelect
                                        id="task-project"
                                        label="Project"
                                        className="task-form-group"
                                        value={formData.projectId}
                                        onChange={(value) =>
                                            handleFormValueChange("projectId", value)
                                        }
                                        required
                                        menuTitle="Choose a project"
                                        options={[
                                            {
                                                value: "",
                                                label: "Select Project",
                                                description: "Choose where this task belongs",
                                                mark: "NEW"
                                            },
                                            ...creatableProjects.map((project) => ({
                                                value: project._id,
                                                label: project.name,
                                                description: "Project"
                                            }))
                                        ]}
                                    />

                                    {/* Task Title */}
                                    <div className="task-form-group">
                                        <label htmlFor="task-title">
                                            Task Title *
                                        </label>

                                        <input
                                            id="task-title"
                                            type="text"
                                            name="title"
                                            value={formData.title}
                                            onChange={handleChange}
                                            placeholder="Enter task title"
                                            maxLength="100"
                                            required
                                        />
                                    </div>

                                    <TaskAssigneePicker
                                        members={projectMembers}
                                        selectedIds={formData.assignedTo}
                                        onChange={handleAssigneeChange}
                                    />

                                    {/* Priority */}
                                    <AppSelect
                                        id="task-priority"
                                        label="Priority"
                                        className="task-form-group"
                                        value={formData.priority}
                                        onChange={(value) =>
                                            handleFormValueChange("priority", value)
                                        }
                                        menuTitle="Set task priority"
                                        options={[
                                            { value: "low", label: "Low" },
                                            { value: "medium", label: "Medium" },
                                            { value: "high", label: "High" }
                                        ]}
                                    />

                                    {/* Due Date */}
                                    <div className="task-form-group">
                                        <label htmlFor="task-due-date">
                                            Due Date
                                        </label>

                                        <input
                                            id="task-due-date"
                                            type="date"
                                            name="dueDate"
                                            value={formData.dueDate}
                                            onChange={handleChange}
                                        />
                                    </div>

                                </div>

                                {/* Description */}
                                <div className="task-form-group">
                                    <label htmlFor="task-description">
                                        Description
                                    </label>

                                    <textarea
                                        id="task-description"
                                        name="description"
                                        value={formData.description}
                                        onChange={handleChange}
                                        placeholder="Describe the task..."
                                        rows="4"
                                    />
                                </div>

                                <div className="task-form-actions">
                                    <button
                                        type="submit"
                                        className="task-primary-btn"
                                        disabled={submitting || projects.length === 0}
                                    >
                                        {submitting
                                            ? "Creating..."
                                            : "Create Task"}
                                    </button>

                                    <button
                                        type="button"
                                        className="task-secondary-btn"
                                        onClick={() => setShowForm(false)}
                                    >
                                        Cancel
                                    </button>
                                </div>

                                {projects.length === 0 && (
                                    <p className="task-form-note">
                                        Create a project before creating a task.
                                    </p>
                                )}
                            </form>
                        </section>
                    )}

                    {/* Task Filters */}
                    <section className="task-filter-card">
                        <div className="task-section-heading">
                            <div>
                                <span className="task-page-eyebrow">
                                    TASK MANAGEMENT
                                </span>

                                <h2>All Tasks</h2>
                            </div>

                            <span className="task-total-count">
                                {tasks.length} Tasks
                            </span>
                        </div>

                        <div className="task-filter-grid">

                            <div className="task-form-group task-search-group">
                                <label htmlFor="task-search">Search</label>

                                <input
                                    id="task-search"
                                    type="search"
                                    name="search"
                                    value={filters.search}
                                    onChange={handleFilterChange}
                                    placeholder="Search task title..."
                                />
                            </div>

                            <AppSelect
                                id="filter-status"
                                label="Status"
                                className="task-form-group"
                                value={filters.status}
                                onChange={(value) =>
                                    handleFilterValueChange("status", value)
                                }
                                menuTitle="Filter by status"
                                options={[
                                    { value: "", label: "All Statuses" },
                                    { value: "todo", label: "To Do" },
                                    { value: "in_progress", label: "In Progress" },
                                    { value: "done", label: "Done" }
                                ]}
                            />

                            <AppSelect
                                id="filter-priority"
                                label="Priority"
                                className="task-form-group"
                                value={filters.priority}
                                onChange={(value) =>
                                    handleFilterValueChange("priority", value)
                                }
                                menuTitle="Filter by priority"
                                options={[
                                    { value: "", label: "All Priorities" },
                                    { value: "low", label: "Low" },
                                    { value: "medium", label: "Medium" },
                                    { value: "high", label: "High" }
                                ]}
                            />

                            <AppSelect
                                id="filter-sort"
                                label="Sort By"
                                className="task-form-group"
                                value={filters.sortBy}
                                onChange={(value) =>
                                    handleFilterValueChange("sortBy", value)
                                }
                                menuTitle="Sort tasks by"
                                options={[
                                    { value: "createdAt", label: "Created Date" },
                                    { value: "dueDate", label: "Due Date" }
                                ]}
                            />

                            <AppSelect
                                id="filter-order"
                                label="Order"
                                className="task-form-group"
                                value={filters.sortOrder}
                                onChange={(value) =>
                                    handleFilterValueChange("sortOrder", value)
                                }
                                menuTitle="Choose sort order"
                                options={[
                                    { value: "desc", label: "Newest First" },
                                    { value: "asc", label: "Oldest First" }
                                ]}
                            />

                            <button
                                type="button"
                                className="task-reset-btn"
                                onClick={resetFilters}
                            >
                                Reset Filters
                            </button>

                        </div>
                    </section>

                    {/* Tasks List */}
                    <section className="task-list-section">

                        {loading ? (
                            <WorkspaceLoader label="Loading tasks..." compact />
                        ) : tasks.length === 0 ? (
                            <div className="task-empty-state">
                                <span>📋</span>
                                <h3>No Tasks Found</h3>
                                <p>
                                    No tasks match your current filters.
                                    Try changing your filters.
                                </p>
                            </div>
                        ) : (
                            <div className="task-list-grid">
                                {tasks.map((task) => (
                                    <article
                                        className="task-item-card"
                                        key={task._id}
                                    >
                                        <div className="task-item-top">
                                            <span className={`task-priority-badge ${task.priority}`}>
                                                {task.priority || "medium"}
                                            </span>

                                            <span className={`task-status-badge ${task.status}`}>
                                                {task.status?.replace("_", " ") || "todo"}
                                            </span>
                                        </div>

                                        <h3>{task.title}</h3>

                                        <p className="task-item-description">
                                            {task.description ||
                                                "No description available."}
                                        </p>

                                        <div className="task-item-meta">
                                            <span>
                                                Project:{" "}
                                                <strong>
                                                    {task.projectId?.name || "Unknown"}
                                                </strong>
                                            </span>

                                            <span>
                                                Assigned:{" "}
                                                <strong>
                                                    {getTaskAssigneeNames(task.assignedTo)
                                                        .join(", ") || "Unassigned"}
                                                </strong>
                                            </span>

                                            <span>
                                                Due Date:{" "}
                                                <strong>
                                                    {task.dueDate
                                                        ? new Date(task.dueDate).toLocaleDateString()
                                                        : "Not set"}
                                                </strong>
                                            </span>
                                        </div>

                                        <div className="task-item-actions">
                                            <Link
                                                to={`/tasks/${task._id}`}
                                                className="task-view-details-btn"
                                            >
                                                View Details
                                                <span>→</span>
                                            </Link>
                                        </div>
                                        
                                    </article>
                                ))}
                            </div>
                        )}
                    </section>

                </main>
            </div>
        </div>
    );
};

export default Tasks;
