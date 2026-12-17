
import { useCallback, useEffect, useState } from "react";

import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import WorkspaceLoader from "../components/WorkspaceLoader";
import AppSelect from "../components/AppSelect";
import { Link } from "react-router-dom";

import {
    getTasks,
    updateTask
} from "../services/taskService";

import {
    getTaskAssigneeNames,
    getTaskAssignees,
    getTaskAssigneeIds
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

const columns = [
    { id: "todo", title: "To Do", description: "Tasks waiting to start" },
    { id: "in_progress", title: "In Progress", description: "Currently being worked on" },
    { id: "done", title: "Done", description: "Successfully completed" }
];

const Kanban = () => {
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [updatingTask, setUpdatingTask] = useState("");
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const currentUser = getSavedUser();
    const currentUserId = getId(currentUser);
    const isAdmin = currentUser?.role === "admin";

    const canUpdateTaskStatus = (task) => {
        const projectManagerId = getId(
            task.projectId?.projectManagerId
        );

        const isProjectManager =
            projectManagerId === currentUserId;

        const assignedUserIds = getTaskAssigneeIds(
            task.assignedTo
        );

        const isAssignedMember =
            assignedUserIds.includes(currentUserId);

        return isAdmin || isProjectManager || isAssignedMember;
    };

    const fetchTasks = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const data = await getTasks();

            setTasks(Array.isArray(data) ? data : []);
        } catch (error) {
            setError(error.message || "Unable to load tasks.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchTasks();
    }, [fetchTasks]);

    const handleStatusChange = async (taskId, newStatus) => {
        const previousTasks = tasks;

        const selectedTask = tasks.find(
            (task) => task._id === taskId
        );

        if (
            !selectedTask ||
            selectedTask.status === newStatus ||
            !canUpdateTaskStatus(selectedTask)
        ) {
            return;
        }

        try {
            setUpdatingTask(taskId);
            setError("");
            setSuccess("");

            setTasks((currentTasks) =>
                currentTasks.map((task) =>
                    task._id === taskId
                        ? { ...task, status: newStatus }
                        : task
                )
            );

            await updateTask(taskId, { status: newStatus });

            setSuccess("Task status updated successfully.");
        } catch (error) {
            setTasks(previousTasks);

            setError(
                error.message || "Unable to update task status."
            );
        } finally {
            setUpdatingTask("");
        }
    };

    const getPriorityLabel = (priority) => {
        const labels = {
            high: "High Priority",
            medium: "Medium Priority",
            low: "Low Priority"
        };

        return labels[priority] || "Medium Priority";
    };

    return (
        <div className="dashboard-layout">
            <Sidebar />

            <div className="dashboard-main">
                <Topbar />

                <main className="dashboard-content kanban-page">

                    <section className="dashboard-header kanban-header">
                        <div className="kanban-header__copy">
                            <span className="kanban-eyebrow">
                                YOUR TEAM WORKSPACE
                            </span>

                            <h1>Task Board</h1>

                            <p>
                                Keep every task moving, from first step to done.
                            </p>
                        </div>

                        <div className="kanban-header-count">
                            <span>Tasks on board</span>
                            <strong>{tasks.length}</strong>
                            <small>Across all stages</small>
                        </div>
                    </section>

                    {error && (
                        <div className="kanban-alert kanban-alert-error">
                            {error}
                        </div>
                    )}

                    {success && (
                        <div className="kanban-alert kanban-alert-success">
                            {success}
                        </div>
                    )}

                    {loading ? (
                        <WorkspaceLoader label="Loading Task Board..." />
                    ) : (
                        <section
                            className="kanban-board"
                            aria-label="Task workflow columns"
                        >

                            {columns.map((column) => {
                                const columnTasks = tasks.filter(
                                    (task) => task.status === column.id
                                );

                                return (
                                    <div
                                        className={`kanban-column kanban-column-${column.id}`}
                                        key={column.id}
                                    >
                                        <div className="kanban-column-header">
                                            <div>
                                                <h2>{column.title}</h2>
                                                <p>{column.description}</p>
                                            </div>

                                            <span className="kanban-column-count">
                                                {columnTasks.length}
                                            </span>
                                        </div>

                                        <div className="kanban-task-list">

                                            {columnTasks.length === 0 ? (
                                                <div className="kanban-empty">
                                                    <span
                                                        className="kanban-empty__icon"
                                                        aria-hidden="true"
                                                    >
                                                        <svg
                                                            viewBox="0 0 24 24"
                                                            fill="none"
                                                        >
                                                            <rect
                                                                x="4"
                                                                y="4.5"
                                                                width="16"
                                                                height="15"
                                                                rx="3"
                                                                stroke="currentColor"
                                                                strokeWidth="1.5"
                                                            />
                                                            <path
                                                                d="M9.3 5v14m5.4-14v14"
                                                                stroke="currentColor"
                                                                strokeWidth="1.5"
                                                                strokeLinecap="round"
                                                            />
                                                        </svg>
                                                    </span>

                                                    <strong>Nothing here yet</strong>
                                                    <span>
                                                        Tasks will show as work moves.
                                                    </span>
                                                </div>
                                            ) : (
                                                columnTasks.map((task) => {
                                                    const canUpdate =
                                                        canUpdateTaskStatus(task);

                                                    return (
                                                        <article
                                                            className={`kanban-task-card kanban-task-card--${task.priority || "medium"}`}
                                                            key={task._id}
                                                        >
                                                            <div className="kanban-task-card-top">
                                                                <span
                                                                    className={`kanban-priority kanban-priority-${task.priority || "medium"}`}
                                                                >
                                                                    {getPriorityLabel(task.priority)}
                                                                </span>
                                                            </div>

                                                            <h3>{task.title}</h3>

                                                            <p className="kanban-task-description">
                                                                {task.description ||
                                                                    "No description available."}
                                                            </p>

                                                            <div className="kanban-task-meta">
                                                                <div className="kanban-task-meta__item">
                                                                    <span>Project</span>

                                                                    <strong
                                                                        title={task.projectId?.name || "Unknown"}
                                                                    >
                                                                        {task.projectId?.name || "Unknown"}
                                                                    </strong>
                                                                </div>

                                                                <div className="kanban-task-meta__assignee">
                                                                    <div
                                                                        className="kanban-task-avatars"
                                                                        aria-hidden="true"
                                                                    >
                                                                        {getTaskAssignees(task.assignedTo).length > 0
                                                                            ? getTaskAssignees(task.assignedTo)
                                                                                .slice(0, 3)
                                                                                .map((member) => (
                                                                                    <span
                                                                                        className="kanban-task-avatar"
                                                                                        key={member._id || member.id || member}
                                                                                        title={member.name || "Team member"}
                                                                                    >
                                                                                        {member.name
                                                                                            ?.charAt(0)
                                                                                            .toUpperCase() || "?"}
                                                                                    </span>
                                                                                ))
                                                                            : (
                                                                                <span className="kanban-task-avatar">
                                                                                    ?
                                                                                </span>
                                                                            )}

                                                                        {getTaskAssignees(task.assignedTo).length > 3 && (
                                                                            <span className="kanban-task-avatar kanban-task-avatar--more">
                                                                                +{getTaskAssignees(task.assignedTo).length - 3}
                                                                            </span>
                                                                        )}
                                                                    </div>

                                                                    <div className="kanban-task-meta__item">
                                                                        <span>Assigned to</span>

                                                                        <strong
                                                                            title={
                                                                                getTaskAssigneeNames(task.assignedTo)
                                                                                    .join(", ") || "Unassigned"
                                                                            }
                                                                        >
                                                                            {getTaskAssigneeNames(task.assignedTo)
                                                                                .join(", ") || "Unassigned"}
                                                                        </strong>
                                                                    </div>
                                                                </div>

                                                                <div className="kanban-task-meta__due">
                                                                    <svg
                                                                        viewBox="0 0 16 16"
                                                                        fill="none"
                                                                        aria-hidden="true"
                                                                    >
                                                                        <rect
                                                                            x="2.25"
                                                                            y="3.5"
                                                                            width="11.5"
                                                                            height="10"
                                                                            rx="2"
                                                                            stroke="currentColor"
                                                                            strokeWidth="1.2"
                                                                        />
                                                                        <path
                                                                            d="M5 2.5v2m6-2v2M2.5 6.5h11"
                                                                            stroke="currentColor"
                                                                            strokeWidth="1.2"
                                                                            strokeLinecap="round"
                                                                        />
                                                                    </svg>

                                                                    <span>
                                                                        {task.dueDate
                                                                            ? `Due ${new Date(task.dueDate).toLocaleDateString(undefined, { month: "short", day: "numeric" })}`
                                                                            : "No due date"}
                                                                    </span>
                                                                </div>
                                                            </div>

                                                            <div className="kanban-status-control">
                                                                <label htmlFor={`status-${task._id}`}>
                                                                    {updatingTask === task._id
                                                                        ? "Updating..."
                                                                        : canUpdate
                                                                            ? "Move to"
                                                                            : "Status locked"}
                                                                </label>

                                                                <AppSelect
                                                                    className="kanban-status-select"
                                                                    id={`status-${task._id}`}
                                                                    variant="kanban"
                                                                    showMarks={false}
                                                                    ariaLabel={`Move ${task.title} to another stage`}
                                                                    value={task.status}
                                                                    disabled={
                                                                        !canUpdate ||
                                                                        updatingTask === task._id
                                                                    }
                                                                    menuTitle="Move task to a stage"
                                                                    onChange={(status) =>
                                                                        handleStatusChange(task._id, status)
                                                                    }
                                                                    options={columns.map((option) => ({
                                                                        value: option.id,
                                                                        label: option.title
                                                                    }))}
                                                                />

                                                                <Link
                                                                    to={`/tasks/${task._id}`}
                                                                    className="task-view-details-btn"
                                                                >
                                                                    View Details
                                                                    <span>→</span>
                                                                </Link>
                                                            </div>
                                                        </article>
                                                    );
                                                })
                                            )}

                                        </div>
                                    </div>
                                );
                            })}

                        </section>
                    )}

                </main>
            </div>
        </div>
    );
};

export default Kanban;
