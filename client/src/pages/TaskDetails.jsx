
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import TaskAssigneePicker from "../components/TaskAssigneePicker";
import WorkspaceLoader from "../components/WorkspaceLoader";
import AppSelect from "../components/AppSelect";

import { getTaskById, updateTask } from "../services/taskService";
import {
    getComments,
    createComment,
    deleteComment
} from "../services/commentService";
import { getTaskActivities } from "../services/activityService";
import {
    getTaskAssigneeIds,
    getTaskAssignees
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

const formatDate = (date) => {
    if (!date) return "Not set";

    return new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
};

const formatDateTime = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
};

const getId = (value) => {
    if (!value) return "";
    return String(value._id || value.id || value);
};

const TaskDetails = () => {
    const { taskId } = useParams();
    const navigate = useNavigate();

    const [task, setTask] = useState(null);
    const [projectDetails, setProjectDetails] = useState(null);
    const [comments, setComments] = useState([]);
    const [activities, setActivities] = useState([]);

    const [commentMessage, setCommentMessage] = useState("");
    const [taskEditForm, setTaskEditForm] = useState({
        title: "",
        description: "",
        assignedTo: [],
        status: "todo",
        priority: "medium",
        dueDate: ""
    });

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [savingTask, setSavingTask] = useState(false);
    const [deletingId, setDeletingId] = useState("");
    const [isEditingTask, setIsEditingTask] = useState(false);

    const [error, setError] = useState("");
    const [commentError, setCommentError] = useState("");
    const [taskEditError, setTaskEditError] = useState("");
    const [activityError, setActivityError] = useState("");
    const commentInputRef = useRef(null);

    const currentUser = getSavedUser();
    const currentUserId = getId(currentUser);
    const isAdmin = currentUser?.role === "admin";
    const taskAssignees = [
        ...(projectDetails?.projectManagerId
            ? [projectDetails.projectManagerId]
            : []),
        ...(projectDetails?.memberIds || [])
    ].filter(Boolean);
    const taskAssignedUsers = getTaskAssignees(task?.assignedTo);
    const canManageTask =
        isAdmin ||
        getId(projectDetails?.projectManagerId) === currentUserId;

    const fetchTaskDetails = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const [taskData, commentData, activityData] =
                await Promise.all([
                    getTaskById(taskId),
                    getComments(taskId),
                    getTaskActivities(taskId)
                ]);

            setTask(taskData);
            setProjectDetails(taskData.projectId);
            setComments(commentData);
            setActivities(activityData);
            setActivityError("");
        } catch (err) {
            setError(err.message || "Unable to load task details.");
        } finally {
            setLoading(false);
        }
    }, [taskId]);

    useEffect(() => {
        fetchTaskDetails();
    }, [fetchTaskDetails]);

    const startEditingTask = () => {
        setTaskEditForm({
            title: task.title || "",
            description: task.description || "",
            assignedTo: getTaskAssigneeIds(task.assignedTo),
            status: task.status || "todo",
            priority: task.priority || "medium",
            dueDate: task.dueDate
                ? new Date(task.dueDate).toISOString().slice(0, 10)
                : ""
        });
        setTaskEditError("");
        setIsEditingTask(true);
    };

    const handleTaskEditValueChange = (name, value) => {
        setTaskEditForm((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const handleTaskEditChange = (event) => {
        handleTaskEditValueChange(event.target.name, event.target.value);
    };

    const handleSaveTask = async (event) => {
        event.preventDefault();

        if (!taskEditForm.title.trim()) {
            setTaskEditError("Task title is required.");
            return;
        }

        try {
            setSavingTask(true);
            setTaskEditError("");
            setActivityError("");

            const response = await updateTask(task._id, {
                ...taskEditForm,
                title: taskEditForm.title.trim(),
                dueDate: taskEditForm.dueDate || null
            });
            const savedTask = response.data || response.task || response;
            const savedAssigneeIds = getTaskAssigneeIds(savedTask.assignedTo);

            setTask((previous) => ({
                ...previous,
                ...savedTask,
                projectId: previous.projectId,
                createdBy: previous.createdBy,
                assignedTo: taskAssignees.filter((member) =>
                    savedAssigneeIds.includes(getId(member))
                )
            }));
            setIsEditingTask(false);

            try {
                setActivities(await getTaskActivities(task._id));
            } catch (activityRefreshError) {
                setActivityError(
                    activityRefreshError.message ||
                    "Task saved, but its activity history could not be refreshed."
                );
            }
        } catch (err) {
            setTaskEditError(err.message || "Unable to update this task.");
        } finally {
            setSavingTask(false);
        }
    };

    const handleAddComment = async (event) => {
        event.preventDefault();

        const message = commentMessage.trim();

        if (!message) {
            setCommentError("Please enter a comment.");
            return;
        }

        try {
            setSubmitting(true);
            setCommentError("");

            const newComment = await createComment(taskId, message);

            setComments((previous) => [...previous, newComment]);
            setCommentMessage("");

            // Refresh activity history after adding a comment.
            const updatedActivities = await getTaskActivities(taskId);
            setActivities(updatedActivities);
        } catch (err) {
            setCommentError(err.message || "Unable to add comment.");
        } finally {
            setSubmitting(false);
            window.requestAnimationFrame(() => {
                commentInputRef.current?.focus();
            });
        }
    };

    const handleCommentKeyDown = (event) => {
        if (
            event.key !== "Enter" ||
            event.shiftKey ||
            event.nativeEvent.isComposing ||
            submitting
        ) {
            return;
        }

        event.preventDefault();
        event.currentTarget.form?.requestSubmit();
    };

    const handleDeleteComment = async (commentId) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this comment?"
        );

        if (!confirmed) return;

        try {
            setDeletingId(commentId);
            setCommentError("");

            await deleteComment(commentId);

            setComments((previous) =>
                previous.filter((comment) => comment._id !== commentId)
            );
        } catch (err) {
            setCommentError(err.message || "Unable to delete comment.");
        } finally {
            setDeletingId("");
        }
    };

    const canDeleteComment = (comment) => {
        const authorId = getId(comment.authorId);

        return isAdmin || authorId === currentUserId;
    };

    const formatActivityChangeValue = (field, value) => {
        if (field !== "assignedTo") {
            return String(value ?? "—");
        }

        const assigneeIds = getTaskAssigneeIds(value);

        if (assigneeIds.length === 0) {
            return "Unassigned";
        }

        return assigneeIds
            .map((assigneeId) =>
                taskAssignees.find(
                    (member) => getId(member) === assigneeId
                )?.name || "Former member"
            )
            .join(", ");
    };

    if (loading) {
        return (
            <div className="dashboard-layout">
                <Sidebar />
                <div className="dashboard-main">
                    <Topbar />
                    <main className="dashboard-content">
                        <WorkspaceLoader
                            label="Loading task details..."
                            compact
                        />
                    </main>
                </div>
            </div>
        );
    }

    if (error || !task) {
        return (
            <div className="dashboard-layout">
                <Sidebar />
                <div className="dashboard-main">
                    <Topbar />
                    <main className="dashboard-content task-details-page">
                        <div className="task-details-error">
                            <h2>Unable to Load Task</h2>
                            <p>{error || "Task not found."}</p>
                            <button
                                type="button"
                                onClick={() => navigate("/tasks")}
                            >
                                Back to Tasks
                            </button>
                        </div>
                    </main>
                </div>
            </div>
        );
    }

    return (
        <div className="dashboard-layout">
            <Sidebar />

            <div className="dashboard-main">
                <Topbar />

                <main className="dashboard-content task-details-page">
                    <section className="task-details-header">
                        <div>
                            <span className="task-details-eyebrow">
                                TASK MANAGEMENT
                            </span>

                            <h1>{task.title}</h1>

                            <p>
                                {task.projectId?.name || "Project"}
                            </p>
                        </div>

                        <div className="task-details-header-actions">
                            <div className="task-details-badges">
                                <span className={`task-detail-status ${task.status}`}>
                                    {(task.status || "todo").replace("_", " ")}
                                </span>

                                <span className={`task-detail-priority ${task.priority}`}>
                                    {task.priority || "medium"} priority
                                </span>
                            </div>

                            <div className="task-details-back">
                                <Link to="/tasks">← Back to Tasks</Link>
                            </div>
                        </div>
                    </section>

                    <section className="task-details-grid">

                        <div className="task-details-main-column">

                            <article className="task-details-card">
                                <div className="task-details-card-heading">
                                    <div>
                                        <span className="task-details-eyebrow">
                                            OVERVIEW
                                        </span>
                                        <h2>Task Information</h2>
                                    </div>
                                    {canManageTask && !isEditingTask && (
                                        <button
                                            type="button"
                                            className="task-details-edit-button"
                                            onClick={startEditingTask}
                                        >
                                            Edit task
                                        </button>
                                    )}
                                </div>

                                {isEditingTask ? (
                                    <form
                                        className="task-edit-form"
                                        onSubmit={handleSaveTask}
                                    >
                                        {taskEditError && (
                                            <div className="task-detail-message error">
                                                {taskEditError}
                                            </div>
                                        )}

                                        <div className="task-form-grid">
                                            <div className="task-form-group">
                                                <label htmlFor="edit-task-title">
                                                    Task title *
                                                </label>
                                                <input
                                                    id="edit-task-title"
                                                    name="title"
                                                    value={taskEditForm.title}
                                                    onChange={handleTaskEditChange}
                                                    maxLength="100"
                                                    required
                                                    disabled={savingTask}
                                                />
                                            </div>

                                            <TaskAssigneePicker
                                                members={taskAssignees}
                                                selectedIds={taskEditForm.assignedTo}
                                                onChange={(assignedTo) =>
                                                    setTaskEditForm((previous) => ({
                                                        ...previous,
                                                        assignedTo
                                                    }))
                                                }
                                                disabled={savingTask}
                                            />

                                            <div className="task-form-group task-edit-form__description">
                                                <label htmlFor="edit-task-description">
                                                    Description
                                                </label>
                                                <textarea
                                                    id="edit-task-description"
                                                    name="description"
                                                    value={taskEditForm.description}
                                                    onChange={handleTaskEditChange}
                                                    rows="4"
                                                    disabled={savingTask}
                                                />
                                            </div>

                                            <AppSelect
                                                id="edit-task-status"
                                                label="Status"
                                                className="task-form-group"
                                                value={taskEditForm.status}
                                                onChange={(value) =>
                                                    handleTaskEditValueChange("status", value)
                                                }
                                                disabled={savingTask}
                                                menuTitle="Update task status"
                                                options={[
                                                    { value: "todo", label: "To do" },
                                                    { value: "in_progress", label: "In progress" },
                                                    { value: "done", label: "Done" }
                                                ]}
                                            />

                                            <AppSelect
                                                id="edit-task-priority"
                                                label="Priority"
                                                className="task-form-group"
                                                value={taskEditForm.priority}
                                                onChange={(value) =>
                                                    handleTaskEditValueChange("priority", value)
                                                }
                                                disabled={savingTask}
                                                menuTitle="Update task priority"
                                                options={[
                                                    { value: "low", label: "Low" },
                                                    { value: "medium", label: "Medium" },
                                                    { value: "high", label: "High" }
                                                ]}
                                            />

                                            <div className="task-form-group">
                                                <label htmlFor="edit-task-due-date">
                                                    Due date
                                                </label>
                                                <input
                                                    id="edit-task-due-date"
                                                    type="date"
                                                    name="dueDate"
                                                    value={taskEditForm.dueDate}
                                                    onChange={handleTaskEditChange}
                                                    disabled={savingTask}
                                                />
                                            </div>
                                        </div>

                                        <div className="task-form-actions">
                                            <button
                                                type="button"
                                                className="task-secondary-btn"
                                                onClick={() => setIsEditingTask(false)}
                                                disabled={savingTask}
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                type="submit"
                                                className="task-primary-btn"
                                                disabled={savingTask}
                                            >
                                                {savingTask ? "Saving..." : "Save changes"}
                                            </button>
                                        </div>
                                    </form>
                                ) : (
                                    <>
                                        <div className="task-detail-description">
                                            <h3>Description</h3>
                                            <p>
                                                {task.description ||
                                                    "No description has been added."}
                                            </p>
                                        </div>

                                        <div className="task-detail-information">
                                            <div>
                                                <span>Project</span>
                                                <strong>
                                                    {task.projectId?.name || "Unknown"}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Assigned To</span>
                                                {taskAssignedUsers.length > 0 ? (
                                                    <div className="task-detail-assignees">
                                                        {taskAssignedUsers.map((member) => (
                                                            <span
                                                                className="task-detail-assignee"
                                                                key={getId(member)}
                                                            >
                                                                {member.name || "Team member"}
                                                            </span>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <strong>Unassigned</strong>
                                                )}
                                            </div>

                                            <div>
                                                <span>Created By</span>
                                                <strong>
                                                    {task.createdBy?.name || "Unknown"}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Due Date</span>
                                                <strong>{formatDate(task.dueDate)}</strong>
                                            </div>

                                            <div>
                                                <span>Created On</span>
                                                <strong>{formatDate(task.createdAt)}</strong>
                                            </div>

                                            <div>
                                                <span>Last Updated</span>
                                                <strong>{formatDate(task.updatedAt)}</strong>
                                            </div>
                                        </div>
                                    </>
                                )}
                            </article>

                            <article className="task-details-card">
                                <div className="task-details-card-heading">
                                    <div>
                                        <span className="task-details-eyebrow">
                                            TEAM CHAT
                                        </span>
                                        <h2>Conversation</h2>
                                    </div>

                                    <span className="task-detail-count">
                                        {comments.length}
                                    </span>
                                </div>

                                {commentError && (
                                    <div className="task-detail-message error">
                                        {commentError}
                                    </div>
                                )}

                                <form
                                    className="task-comment-form"
                                    onSubmit={handleAddComment}
                                >
                                    <textarea
                                        ref={commentInputRef}
                                        value={commentMessage}
                                        onChange={(event) =>
                                            setCommentMessage(event.target.value)
                                        }
                                        onKeyDown={handleCommentKeyDown}
                                        placeholder="Message your team..."
                                        aria-label="Message your team"
                                        rows="2"
                                        maxLength="1000"
                                        disabled={submitting}
                                    />

                                    <div className="task-comment-form-footer">
                                        <span>
                                            {commentMessage.length}/1000 · Enter to send
                                        </span>

                                        <button
                                            type="submit"
                                            disabled={submitting}
                                        >
                                            {submitting
                                                ? "Sending..."
                                                : "Send message"}
                                        </button>
                                    </div>
                                </form>

                                <div
                                    className="task-comments-list"
                                    role="log"
                                    aria-label="Team chat messages"
                                    aria-live="polite"
                                    aria-relevant="additions text"
                                >
                                    {comments.length === 0 ? (
                                        <div className="task-detail-empty">
                                            <h3>Start the conversation</h3>
                                            <p>
                                                Send a message to get your team talking.
                                            </p>
                                        </div>
                                    ) : (
                                        comments.map((comment) => {
                                            const isOwnComment =
                                                getId(comment.authorId) === currentUserId;

                                            return (
                                                <div
                                                    className={`task-comment-item ${
                                                        isOwnComment
                                                            ? "task-comment-item--own"
                                                            : ""
                                                    }`}
                                                    key={comment._id}
                                                >
                                                    <div className="task-comment-avatar">
                                                        {comment.authorId?.name
                                                            ?.charAt(0)
                                                            .toUpperCase() || "U"}
                                                    </div>

                                                    <div className="task-comment-content">
                                                        <div className="task-comment-top">
                                                            <div>
                                                                <strong>
                                                                    {comment.authorId?.name ||
                                                                        "User"}
                                                                </strong>
                                                                {isOwnComment && (
                                                                    <span className="task-comment-you">
                                                                        You
                                                                    </span>
                                                                )}
                                                                <span>
                                                                    {formatDateTime(
                                                                        comment.createdAt
                                                                    )}
                                                                </span>
                                                            </div>

                                                            {canDeleteComment(comment) && (
                                                                <button
                                                                    type="button"
                                                                    className="task-comment-delete"
                                                                    onClick={() =>
                                                                        handleDeleteComment(
                                                                            comment._id
                                                                        )
                                                                    }
                                                                    disabled={
                                                                        deletingId === comment._id
                                                                    }
                                                                >
                                                                    {deletingId === comment._id
                                                                        ? "Deleting..."
                                                                        : "Delete"}
                                                                </button>
                                                            )}
                                                        </div>

                                                        <p>{comment.message}</p>
                                                    </div>
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            </article>
                        </div>

                        <aside className="task-details-side-column">
                            <article className="task-details-card task-activity-card">
                                <div className="task-details-card-heading">
                                    <div>
                                        <span className="task-details-eyebrow">
                                            TASK HISTORY
                                        </span>
                                        <h2>Activity</h2>
                                    </div>

                                    <span className="task-detail-count">
                                        {activities.length}
                                    </span>
                                </div>

                                {activityError && (
                                    <div className="task-detail-message error">
                                        {activityError}
                                    </div>
                                )}

                                {activities.length === 0 ? (
                                    <div className="task-detail-empty">
                                        <h3>No activity yet</h3>
                                        <p>
                                            Task updates will appear here.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="task-activity-list">
                                        {activities.map((activity) => (
                                            <div
                                                className="task-activity-item"
                                                key={activity._id}
                                            >
                                                <span className="task-activity-dot" />

                                                <div>
                                                    <strong>
                                                        {activity.action || "Task Updated"}
                                                    </strong>

                                                    <p>
                                                        {activity.actorId?.name ||
                                                            "A team member"}
                                                    </p>

                                                    {activity.details?.title && (
                                                        <p>
                                                            {activity.details.title}
                                                        </p>
                                                    )}

                                                    {activity.details?.changes && (
                                                        <div className="task-activity-changes">
                                                            {Object.entries(
                                                                activity.details.changes
                                                            ).map(([field, change]) => (
                                                                <p key={field}>
                                                                    <strong>
                                                                        {field === "assignedTo"
                                                                            ? "Assignees"
                                                                            : field}
                                                                        :
                                                                    </strong>{" "}
                                                                    {formatActivityChangeValue(
                                                                        field,
                                                                        change.from
                                                                    )}{" "}
                                                                    →{" "}
                                                                    {formatActivityChangeValue(
                                                                        field,
                                                                        change.to
                                                                    )}
                                                                </p>
                                                            ))}
                                                        </div>
                                                    )}

                                                    <small>
                                                        {formatDateTime(
                                                            activity.createdAt
                                                        )}
                                                    </small>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </article>
                        </aside>

                    </section>
                </main>
            </div>
        </div>
    );
};

export default TaskDetails;
