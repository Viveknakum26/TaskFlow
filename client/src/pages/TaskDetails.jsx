
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import TaskAssigneePicker from "../components/TaskAssigneePicker";
import WorkspaceLoader from "../components/WorkspaceLoader";
import AppSelect from "../components/AppSelect";

import { deleteTask, getTaskById, updateTask } from "../services/taskService";
import {
    getComments,
    createComment,
    deleteComment,
    getCommentAttachment
} from "../services/commentService";
import { getTaskActivities } from "../services/activityService";
import {
    getTaskAssigneeIds,
    getTaskAssignees,
    isTaskAssignedTo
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

const MAX_COMMENT_ATTACHMENTS = 5;
const MAX_COMMENT_ATTACHMENT_SIZE = 12 * 1024 * 1024;
const ALLOWED_ATTACHMENT_EXTENSIONS = new Set([
    "aac", "csv", "doc", "docx", "flac", "gif", "jpeg", "jpg",
    "m4a", "mp3", "mp4", "ogg", "pdf", "png", "ppt", "pptx",
    "rtf", "txt", "wav", "webm", "webp", "xls", "xlsx", "zip"
]);

const formatFileSize = (size) => {
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(0)} KB`;
    return `${(size / (1024 * 1024)).toFixed(1)} MB`;
};

const isAudioAttachment = (attachment) => {
    const extension = attachment.name?.split(".").pop()?.toLowerCase();
    return attachment.mimeType?.startsWith("audio/") ||
        ["aac", "flac", "m4a", "mp3", "ogg", "wav", "webm"].includes(extension);
};

const getAttachmentPreviewType = (attachment) => {
    const extension = attachment.name?.split(".").pop()?.toLowerCase();

    if (attachment.mimeType?.startsWith("image/") ||
        ["gif", "jpeg", "jpg", "png", "webp"].includes(extension)) {
        return "image";
    }
    if (isAudioAttachment(attachment)) return "audio";
    if (attachment.mimeType === "application/pdf" || extension === "pdf") {
        return "pdf";
    }

    return "";
};

const PendingAudioPreview = ({ file }) => {
    const [audioUrl, setAudioUrl] = useState("");

    useEffect(() => {
        const url = URL.createObjectURL(file);
        setAudioUrl(url);

        return () => URL.revokeObjectURL(url);
    }, [file]);

    if (!audioUrl) return null;

    return (
        <audio
            className="task-comment-pending-audio"
            controls
            preload="metadata"
            src={audioUrl}
            aria-label="Preview recorded voice message"
        />
    );
};

const TaskCommentAttachment = ({ commentId, attachment, onDownload, downloading }) => {
    const [previewUrl, setPreviewUrl] = useState("");
    const [previewError, setPreviewError] = useState("");
    const previewType = getAttachmentPreviewType(attachment);

    useEffect(() => {
        if (!previewType) return undefined;

        let isCurrent = true;
        let objectUrl = "";

        getCommentAttachment(commentId, attachment.fileId)
            .then((blob) => {
                if (!isCurrent) return;
                objectUrl = URL.createObjectURL(blob);
                setPreviewUrl(objectUrl);
            })
            .catch((error) => {
                if (isCurrent) {
                    setPreviewError(error.message || "Unable to preview this file.");
                }
            });

        return () => {
            isCurrent = false;
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [attachment.fileId, commentId, previewType]);

    return (
        <div className={`task-comment-attachment task-comment-attachment--${previewType || "file"}`}>
            {previewType === "image" && previewUrl && (
                <a
                    className="task-comment-image-preview"
                    href={previewUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Open image ${attachment.name}`}
                >
                    <img src={previewUrl} alt={attachment.name} loading="lazy" />
                </a>
            )}

            {previewType === "audio" && previewUrl && (
                <audio
                    className="task-comment-audio-player"
                    controls
                    preload="metadata"
                    src={previewUrl}
                    aria-label={`Audio attachment: ${attachment.name}`}
                />
            )}

            {previewType === "pdf" && previewUrl && (
                <iframe
                    className="task-comment-pdf-preview"
                    src={previewUrl}
                    title={`PDF preview: ${attachment.name}`}
                    loading="lazy"
                />
            )}

            <div className="task-comment-attachment-bottom">
                <div className="task-comment-attachment-info">
                    <span className="task-comment-file-icon">
                        {previewType === "audio"
                            ? "AUDIO"
                            : attachment.name?.split(".").pop()?.toUpperCase() || "FILE"}
                    </span>
                    <span className="task-comment-file-name">
                        <strong>{attachment.name}</strong>
                        <small>{formatFileSize(attachment.size)}</small>
                    </span>
                </div>
                <div className="task-comment-attachment-actions">
                    {previewType && !previewUrl && (
                        <span className="task-comment-preview-state" role="status">
                            {previewError || "Loading preview..."}
                        </span>
                    )}
                    <button
                        type="button"
                        onClick={onDownload}
                        disabled={downloading}
                    >
                        {downloading ? "Downloading..." : "Download"}
                    </button>
                </div>
            </div>
        </div>
    );
};

const TaskDetails = () => {
    const { taskId } = useParams();
    const navigate = useNavigate();

    const [task, setTask] = useState(null);
    const [projectDetails, setProjectDetails] = useState(null);
    const [comments, setComments] = useState([]);
    const [activities, setActivities] = useState([]);

    const [commentMessage, setCommentMessage] = useState("");
    const [commentAttachments, setCommentAttachments] = useState([]);
    const [attachmentActionId, setAttachmentActionId] = useState("");
    const [isRecordingAudio, setIsRecordingAudio] = useState(false);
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
    const [deletingTask, setDeletingTask] = useState(false);
    const [deletingId, setDeletingId] = useState("");
    const [isEditingTask, setIsEditingTask] = useState(false);

    const [error, setError] = useState("");
    const [commentError, setCommentError] = useState("");
    const [taskEditError, setTaskEditError] = useState("");
    const [activityError, setActivityError] = useState("");
    const commentInputRef = useRef(null);
    const commentsListRef = useRef(null);
    const attachmentInputRef = useRef(null);
    const mediaRecorderRef = useRef(null);
    const mediaStreamRef = useRef(null);
    const recordedChunksRef = useRef([]);
    const recordedBytesRef = useRef(0);
    const recordingLimitReachedRef = useRef(false);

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
    const isProjectMember = projectDetails?.memberIds?.some(
        (member) => getId(member) === currentUserId
    );
    const canCommentOnTask =
        canManageTask ||
        isProjectMember ||
        isTaskAssignedTo(task?.assignedTo, currentUserId);

    const fetchTaskDetails = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const taskData = await getTaskById(taskId);

            setTask(taskData);
            setProjectDetails(taskData.projectId);

            const [commentsResult, activitiesResult] = await Promise.allSettled([
                getComments(taskId),
                getTaskActivities(taskId)
            ]);

            if (commentsResult.status === "fulfilled") {
                setComments(commentsResult.value);
                setCommentError("");
            } else {
                setComments([]);
                setCommentError(
                    commentsResult.reason?.message ||
                    "Unable to load task comments."
                );
            }

            if (activitiesResult.status === "fulfilled") {
                setActivities(activitiesResult.value);
                setActivityError("");
            } else {
                setActivities([]);
                setActivityError(
                    activitiesResult.reason?.message ||
                    "Unable to load task activity."
                );
            }
        } catch (err) {
            setError(err.message || "Unable to load task details.");
        } finally {
            setLoading(false);
        }
    }, [taskId]);

    useEffect(() => {
        fetchTaskDetails();
    }, [fetchTaskDetails]);

    useEffect(() => {
        const commentsList = commentsListRef.current;
        if (commentsList) {
            commentsList.scrollTop = commentsList.scrollHeight;
        }
    }, [comments]);

    useEffect(() => () => {
        const recorder = mediaRecorderRef.current;
        if (recorder) {
            recorder.ondataavailable = null;
            recorder.onerror = null;
            recorder.onstop = null;
            if (recorder.state === "recording") recorder.stop();
        }
        mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    }, []);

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

    const handleDeleteTask = async () => {
        const confirmed = window.confirm(
            `Delete "${task.title}" and its comments and activity history? This cannot be undone.`
        );

        if (!confirmed) return;

        try {
            setDeletingTask(true);
            setError("");
            await deleteTask(task._id);
            navigate("/tasks", { replace: true });
        } catch (err) {
            setError(err.message || "Unable to delete this task.");
            setDeletingTask(false);
        }
    };

    const handleAddComment = async (event) => {
        event.preventDefault();

        const message = commentMessage.trim();

        if (!message && commentAttachments.length === 0) {
            setCommentError("Add a message or attach a file.");
            return;
        }

        try {
            setSubmitting(true);
            setCommentError("");

            const newComment = await createComment(
                taskId,
                message,
                commentAttachments
            );

            setComments((previous) => [...previous, newComment]);
            setCommentMessage("");
            setCommentAttachments([]);

            try {
                setActivities(await getTaskActivities(taskId));
                setActivityError("");
            } catch (activityRefreshError) {
                setActivityError(
                    activityRefreshError.message ||
                    "Message sent, but activity history could not be refreshed."
                );
            }
        } catch (err) {
            setCommentError(err.message || "Unable to add comment.");
        } finally {
            setSubmitting(false);
            window.requestAnimationFrame(() => {
                commentInputRef.current?.focus();
            });
        }
    };

    const handleAttachmentSelection = (event) => {
        const selectedFiles = Array.from(event.target.files || []);
        event.target.value = "";

        if (selectedFiles.length === 0) return;

        const acceptedFiles = [];
        let selectionError = "";

        for (const file of selectedFiles) {
            const extension = file.name.split(".").pop()?.toLowerCase();

            if (!ALLOWED_ATTACHMENT_EXTENSIONS.has(extension)) {
                selectionError = `${file.name} is not a supported file type.`;
                continue;
            }
            if (file.size > MAX_COMMENT_ATTACHMENT_SIZE) {
                selectionError = `${file.name} is larger than 12 MB.`;
                continue;
            }
            if (
                commentAttachments.length + acceptedFiles.length >=
                MAX_COMMENT_ATTACHMENTS
            ) {
                selectionError = "You can attach up to 5 files per message.";
                break;
            }

            acceptedFiles.push(file);
        }

        if (acceptedFiles.length > 0) {
            setCommentAttachments((previous) => [...previous, ...acceptedFiles]);
        }
        setCommentError(selectionError);
    };

    const handleRemovePendingAttachment = (fileIndex) => {
        setCommentAttachments((previous) =>
            previous.filter((file, index) => index !== fileIndex)
        );
    };

    const stopAudioRecording = () => {
        if (mediaRecorderRef.current?.state === "recording") {
            mediaRecorderRef.current.stop();
        }
    };

    const handleStartAudioRecording = async () => {
        if (commentAttachments.length >= MAX_COMMENT_ATTACHMENTS) {
            setCommentError("You can attach up to 5 files per message.");
            return;
        }
        if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
            setCommentError("Audio recording is not supported by this browser.");
            return;
        }

        try {
            setCommentError("");
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const preferredMimeType = "audio/webm;codecs=opus";
            const recorderOptions = window.MediaRecorder.isTypeSupported(preferredMimeType)
                ? { mimeType: preferredMimeType }
                : undefined;
            const recorder = new window.MediaRecorder(stream, recorderOptions);

            mediaStreamRef.current = stream;
            recordedChunksRef.current = [];
            recordedBytesRef.current = 0;
            recordingLimitReachedRef.current = false;
            recorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    if (
                        recordedBytesRef.current + event.data.size >
                        MAX_COMMENT_ATTACHMENT_SIZE
                    ) {
                        recordingLimitReachedRef.current = true;
                        if (recorder.state === "recording") recorder.stop();
                        return;
                    }
                    recordedBytesRef.current += event.data.size;
                    recordedChunksRef.current.push(event.data);
                }
            };
            recorder.onerror = () => {
                setCommentError("Audio recording failed. Please try again.");
            };
            recorder.onstop = () => {
                const blob = new Blob(recordedChunksRef.current, {
                    type: recorder.mimeType || "audio/webm"
                });
                const extension = blob.type.includes("mp4")
                    ? "mp4"
                    : blob.type.includes("ogg")
                        ? "ogg"
                        : "webm";

                stream.getTracks().forEach((track) => track.stop());
                mediaStreamRef.current = null;
                setIsRecordingAudio(false);
                if (recordingLimitReachedRef.current) {
                    setCommentError("Recording reached 12 MB and was stopped.");
                }

                if (blob.size === 0) {
                    setCommentError("No audio was captured. Please try again.");
                    return;
                }
                if (blob.size > MAX_COMMENT_ATTACHMENT_SIZE) {
                    setCommentError("This recording is larger than 12 MB.");
                    return;
                }

                const recording = new File(
                    [blob],
                    `voice-message-${Date.now()}.${extension}`,
                    { type: blob.type }
                );
                setCommentAttachments((previous) =>
                    previous.length < MAX_COMMENT_ATTACHMENTS
                        ? [...previous, recording]
                        : previous
                );
            };

            mediaRecorderRef.current = recorder;
            recorder.start(1000);
            setIsRecordingAudio(true);
        } catch (error) {
            setCommentError(
                error.name === "NotAllowedError"
                    ? "Allow microphone access to record audio."
                    : "Unable to start audio recording."
            );
        }
    };

    const handleDownloadAttachment = async (comment, attachment) => {
        const actionId = `${comment._id}:${attachment.fileId}`;

        try {
            setAttachmentActionId(actionId);
            const blob = await getCommentAttachment(comment._id, attachment.fileId);
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = attachment.name;
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch (error) {
            setCommentError(error.message || "Unable to download attachment.");
        } finally {
            setAttachmentActionId("");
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
                                    {String(task.status || "todo").replace("_", " ")}
                                </span>

                                <span className={`task-detail-priority ${task.priority}`}>
                                    {task.priority || "medium"} priority
                                </span>
                            </div>

                            <div className="task-details-back">
                                <Link to="/tasks">← Back to Tasks</Link>
                            </div>
                            {canManageTask && (
                                <button
                                    type="button"
                                    className="task-details-delete-button"
                                    onClick={handleDeleteTask}
                                    disabled={deletingTask || savingTask}
                                >
                                    {deletingTask ? "Deleting..." : "Delete task"}
                                </button>
                            )}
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
                                                ].filter((option) =>
                                                    task.projectId?.status !== "completed" ||
                                                    option.value === taskEditForm.status ||
                                                    option.value === "done"
                                                )}
                                            />
                                            {task.projectId?.status === "completed" && (
                                                <p className="task-form-note">
                                                    Reopen the project before moving this task back to an open status.
                                                </p>
                                            )}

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
                                                                        change?.from
                                                                    )}{" "}
                                                                    →{" "}
                                                                    {formatActivityChangeValue(
                                                                        field,
                                                                        change?.to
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
                        </div>

                        <aside className="task-details-side-column">
                            <article className="task-details-card task-chat-card">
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

                                {canCommentOnTask && (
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
                                        disabled={submitting || isRecordingAudio}
                                    />

                                    <div className="task-comment-tools">
                                        <input
                                            ref={attachmentInputRef}
                                            className="task-comment-file-input"
                                            type="file"
                                            multiple
                                            accept=".aac,.csv,.doc,.docx,.flac,.gif,.jpeg,.jpg,.m4a,.mp3,.mp4,.ogg,.pdf,.png,.ppt,.pptx,.rtf,.txt,.wav,.webm,.webp,.xls,.xlsx,.zip"
                                            onChange={handleAttachmentSelection}
                                            disabled={submitting || isRecordingAudio}
                                            aria-label="Choose files to attach"
                                        />
                                        <button
                                            type="button"
                                            className="task-comment-tool-btn"
                                            onClick={() => attachmentInputRef.current?.click()}
                                            disabled={
                                                submitting ||
                                                isRecordingAudio ||
                                                commentAttachments.length >= MAX_COMMENT_ATTACHMENTS
                                            }
                                        >
                                            <span aria-hidden="true">＋</span>
                                            Attach files
                                        </button>
                                        <span className="task-comment-attachment-limit">
                                            5 files · 12 MB each
                                        </span>
                                        <span
                                            className="task-comment-character-count"
                                            aria-live="polite"
                                        >
                                            {isRecordingAudio
                                                ? "Recording..."
                                                : `${commentMessage.length}/1000`}
                                        </span>
                                        <div className="task-comment-send-actions">
                                            <button
                                                type="button"
                                                className={`task-comment-mic-btn${isRecordingAudio ? " is-recording" : ""}`}
                                                onClick={
                                                    isRecordingAudio
                                                        ? stopAudioRecording
                                                        : handleStartAudioRecording
                                                }
                                                disabled={
                                                    submitting ||
                                                    (!isRecordingAudio &&
                                                        commentAttachments.length >= MAX_COMMENT_ATTACHMENTS)
                                                }
                                                aria-label={
                                                    isRecordingAudio
                                                        ? "Stop audio recording"
                                                        : "Record audio message"
                                                }
                                                aria-pressed={isRecordingAudio}
                                                title={
                                                    isRecordingAudio
                                                        ? "Stop recording"
                                                        : "Record audio message"
                                                }
                                            >
                                                {isRecordingAudio ? (
                                                    <svg viewBox="0 0 24 24" aria-hidden="true">
                                                        <rect x="7" y="7" width="10" height="10" rx="2" />
                                                    </svg>
                                                ) : (
                                                    <svg viewBox="0 0 24 24" aria-hidden="true">
                                                        <rect x="9" y="3" width="6" height="12" rx="3" />
                                                        <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3m-3 0h6" />
                                                    </svg>
                                                )}
                                            </button>
                                            <button
                                                type="submit"
                                                disabled={
                                                    submitting ||
                                                    isRecordingAudio ||
                                                    (!commentMessage.trim() && commentAttachments.length === 0)
                                                }
                                            >
                                                {submitting
                                                    ? "Sending..."
                                                    : "Send message"}
                                            </button>
                                        </div>
                                    </div>

                                    {isRecordingAudio && (
                                        <div
                                            className="task-comment-recording-status"
                                            role="status"
                                        >
                                            <span /> Recording audio
                                        </div>
                                    )}

                                    {commentAttachments.length > 0 && (
                                        <div className="task-comment-pending-files">
                                            {commentAttachments.map((file, index) => {
                                                const isVoiceMessage = file.type.startsWith("audio/");

                                                return (
                                                    <div
                                                        className="task-comment-pending-file"
                                                        key={`${file.name}-${file.size}-${index}`}
                                                    >
                                                        <span className="task-comment-file-icon">
                                                            {isVoiceMessage
                                                                ? "VOICE"
                                                                : file.name.split(".").pop()?.toUpperCase()}
                                                        </span>
                                                        <span className="task-comment-file-name">
                                                            <strong>
                                                                {isVoiceMessage
                                                                    ? "Voice message"
                                                                    : file.name}
                                                            </strong>
                                                            <small>{formatFileSize(file.size)}</small>
                                                        </span>
                                                        {isVoiceMessage && (
                                                            <PendingAudioPreview file={file} />
                                                        )}
                                                        <button
                                                            type="button"
                                                            onClick={() => handleRemovePendingAttachment(index)}
                                                            disabled={submitting || isRecordingAudio}
                                                            aria-label={`Remove ${isVoiceMessage ? "voice message" : file.name}`}
                                                        >
                                                            Remove
                                                        </button>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}


                                    </form>
                                )}

                                <div
                                    ref={commentsListRef}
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
                                                    }${comment.attachments?.length ? " task-comment-item--has-attachments" : ""}`}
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

                                                        {comment.message && (
                                                            <p>{comment.message}</p>
                                                        )}

                                                        {comment.attachments?.length > 0 && (
                                                            <div className="task-comment-attachments">
                                                                {comment.attachments.map((attachment) => {
                                                                    const actionId = `${comment._id}:${attachment.fileId}`;

                                                                    return (
                                                                        <TaskCommentAttachment
                                                                            key={attachment.fileId}
                                                                            commentId={comment._id}
                                                                            attachment={attachment}
                                                                            onDownload={() =>
                                                                                handleDownloadAttachment(comment, attachment)
                                                                            }
                                                                            downloading={attachmentActionId === actionId}
                                                                        />
                                                                    );
                                                                })}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            </article>
                        </aside>

                    </section>
                </main>
            </div>
        </div>
    );
};

export default TaskDetails;
