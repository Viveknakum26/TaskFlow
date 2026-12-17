
import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";

import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import WorkspaceLoader from "../components/WorkspaceLoader";
import AppSelect from "../components/AppSelect";

import {
    getProjectById,
    updateProject,
    deleteProject,
    addProjectMember,
    removeProjectMember,
    getAvailableProjectMembers
} from "../services/projectService";

const ProjectDetails = () => {
    const { projectId } = useParams();
    const navigate = useNavigate();

    const [project, setProject] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [isEditing, setIsEditing] = useState(false);
    const [isClosing, setIsClosing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const editDialogRef = useRef(null);

    const [formData, setFormData] = useState({
        name: "",
        description: ""
    });

    const [availableMembers, setAvailableMembers] = useState([]);
    const [selectedMember, setSelectedMember] = useState("");
    const [memberLoading, setMemberLoading] = useState(false);

    // Fetch Project Details
    const fetchProject = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const data = await getProjectById(projectId);
            const projectData = data.project || data;

            setProject(projectData);

            setFormData({
                name: projectData.name || "",
                description: projectData.description || ""
            });
        } catch (error) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    }, [projectId]);

    // Fetch Available Members
    const fetchAvailableMembers = useCallback(async () => {
        try {
            const data = await getAvailableProjectMembers(projectId);
            setAvailableMembers(data.users || []);
        } catch (error) {
            setAvailableMembers([]);
            console.error("Fetch Available Members Error:", error);
        }
    }, [projectId]);

    useEffect(() => {
        fetchProject();
        fetchAvailableMembers();
    }, [fetchProject, fetchAvailableMembers]);

    useEffect(() => {
        const dialog = editDialogRef.current;
        if (!isEditing || !dialog) return undefined;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        if (!dialog.open) {
            dialog.showModal();
        }

        return () => {
            document.body.style.overflow = previousOverflow;
            if (dialog.open) {
                dialog.close();
            }
        };
    }, [isEditing]);

    // Handle Form Changes
    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const openEditor = () => {
        setError("");
        setSuccess("");
        setIsClosing(false);
        setFormData({
            name: project.name || "",
            description: project.description || ""
        });
        setIsEditing(true);
    };

    const closeEditor = () => {
        if (isSaving || isClosing) return;
        setIsClosing(true);
    };

    const finishEditorClose = (event) => {
        if (
            !isClosing ||
            event.target !== event.currentTarget ||
            event.animationName !== "modal-exit"
        ) {
            return;
        }

        setIsEditing(false);
        setIsClosing(false);
        setError("");
        setFormData({
            name: project.name || "",
            description: project.description || ""
        });
    };

    // Update Project
    const handleUpdate = async (e) => {
        e.preventDefault();
        if (isSaving || isClosing) return;

        try {
            setIsSaving(true);
            setError("");
            setSuccess("");

            const data = await updateProject(projectId, formData);
            const updatedProject = data.project || data;

            setProject(updatedProject);

            setFormData({
                name: updatedProject.name || "",
                description: updatedProject.description || ""
            });

            setIsClosing(true);
            setSuccess("Project updated successfully!");
        } catch (error) {
            setError(error.message);
        } finally {
            setIsSaving(false);
        }
    };

    // Delete Project
    const handleDelete = async () => {
        const confirmDelete = window.confirm(
            "Are you sure you want to delete this project? This action cannot be undone."
        );

        if (!confirmDelete) return;

        try {
            setError("");
            await deleteProject(projectId);
            navigate("/projects");
        } catch (error) {
            setError(error.message);
        }
    };

    // Add Member
    const handleAddMember = async () => {
        if (!selectedMember) {
            setError("Please select a member.");
            return;
        }

        try {
            setMemberLoading(true);
            setError("");
            setSuccess("");

            await addProjectMember(projectId, selectedMember);

            setSelectedMember("");

            await Promise.all([
                fetchProject(),
                fetchAvailableMembers()
            ]);

            setSuccess("Member added successfully!");
        } catch (error) {
            setError(error.message);
        } finally {
            setMemberLoading(false);
        }
    };

    // Remove Member
    const handleRemoveMember = async (userId) => {
        const confirmed = window.confirm(
            "Are you sure you want to remove this member?"
        );

        if (!confirmed) return;

        try {
            setMemberLoading(true);
            setError("");
            setSuccess("");

            await removeProjectMember(projectId, userId);

            await Promise.all([
                fetchProject(),
                fetchAvailableMembers()
            ]);

            setSuccess("Member removed successfully!");
        } catch (error) {
            setError(error.message);
        } finally {
            setMemberLoading(false);
        }
    };

    return (
        <div className="dashboard-layout">
            <Sidebar />

            <div className="dashboard-main">
                <Topbar />

                <main className="dashboard-content project-details-page">

                    {/* Page Header */}
                    <section className="dashboard-header project-details-header">
                        <div>
                            <span className="project-page-eyebrow">
                                PROJECT WORKSPACE
                            </span>
                            <h1>Project Details</h1>
                            <p>View and manage your project and team.</p>
                        </div>

                        <Link
                            to="/projects"
                            className="project-back-link"
                        >
                            <span>←</span> Back to Projects
                        </Link>
                    </section>

                    {/* Messages */}
                    {error && !isEditing && (
                        <div className="project-alert project-alert-error">
                            {error}
                        </div>
                    )}

                    {success && (
                        <div className="project-alert project-alert-success">
                            {success}
                        </div>
                    )}

                    {loading && (
                        <WorkspaceLoader label="Loading project details..." />
                    )}

                    {!loading && project && (
                        <>
                        <div className="project-details-grid">

                            {/* Main Project Information */}
                            <section className="project-info-card">

                                <div className="project-card-heading">
                                    <div>
                                        <span className="project-page-eyebrow">
                                            PROJECT OVERVIEW
                                        </span>
                                        <h2>{project.name}</h2>
                                    </div>

                                    <span
                                        className={`project-status-badge ${
                                            project.status === "completed"
                                                ? "completed"
                                                : "active"
                                        }`}
                                    >
                                        {project.status}
                                    </span>
                                </div>

                                <p className="project-description">
                                    {project.description ||
                                        "No description available for this project."}
                                </p>

                                <div className="project-info-divider"></div>

                                <div className="project-meta-grid">
                                    <div className="project-meta-item">
                                        <span>Team Members</span>
                                        <strong>
                                            {project.memberIds?.length || 0}
                                        </strong>
                                    </div>

                                    <div className="project-meta-item">
                                        <span>Project Status</span>
                                        <strong>
                                            {project.status || "Active"}
                                        </strong>
                                    </div>

                                    <div className="project-meta-item">
                                        <span>Created At</span>
                                        <strong>
                                            {project.createdAt
                                                ? new Date(
                                                    project.createdAt
                                                ).toLocaleDateString()
                                                : "Not available"}
                                        </strong>
                                    </div>
                                </div>

                                <div className="project-info-divider"></div>

                                <div className="project-action-buttons">
                                    <button
                                        type="button"
                                        className="project-primary-btn"
                                        onClick={openEditor}
                                        aria-haspopup="dialog"
                                    >
                                        Edit Project
                                    </button>

                                    <button
                                        type="button"
                                        className="project-danger-btn"
                                        onClick={handleDelete}
                                    >
                                        Delete Project
                                    </button>
                                </div>
                            </section>

                            {/* Team Members */}
                            <section className="project-team-card">

                                <div className="project-section-heading">
                                    <div>
                                        <span className="project-page-eyebrow">
                                            COLLABORATION
                                        </span>
                                        <h2>Team Members</h2>
                                        <p>
                                            Manage people working on this project.
                                        </p>
                                    </div>

                                    <span className="project-member-count">
                                        {project.memberIds?.length || 0} Members
                                    </span>
                                </div>

                                {/* Add Member */}
                                <div className="project-add-member">
                                    <AppSelect
                                        id="project-member-select"
                                        label="Add Team Member"
                                        className="project-form-group"
                                        value={selectedMember}
                                        onChange={setSelectedMember}
                                        disabled={
                                            memberLoading || availableMembers.length === 0
                                        }
                                        menuTitle="Choose a team member"
                                        options={[
                                            {
                                                value: "",
                                                label: availableMembers.length > 0
                                                    ? "Choose a member"
                                                    : "No members available",
                                                description: availableMembers.length > 0
                                                    ? "Add a teammate to this project"
                                                    : "There are no eligible members to add right now"
                                            },
                                            ...availableMembers.map((member) => ({
                                                value: member._id,
                                                label: member.name,
                                                description: member.email
                                            }))
                                        ]}
                                    />

                                    <button
                                        type="button"
                                        className="project-primary-btn project-add-btn"
                                        onClick={handleAddMember}
                                        disabled={
                                            memberLoading || !selectedMember
                                        }
                                    >
                                        {memberLoading
                                            ? "Please Wait..."
                                            : "+ Add Member"}
                                    </button>
                                </div>

                                <div className="project-info-divider"></div>

                                {/* Current Members */}
                                <div className="project-current-members">
                                    <h3>Current Members</h3>

                                    {project.memberIds?.length > 0 ? (
                                        <div className="project-members-list">
                                            {project.memberIds.map((member) => (
                                                <div
                                                    className="project-member-item"
                                                    key={member._id}
                                                >
                                                    <div className="project-member-avatar">
                                                        {member.name
                                                            ?.charAt(0)
                                                            .toUpperCase() || "U"}
                                                    </div>

                                                    <div className="project-member-info">
                                                        <strong>
                                                            {member.name}
                                                        </strong>
                                                        <span>{member.email}</span>
                                                        <small>{member.role}</small>
                                                    </div>

                                                    <button
                                                        type="button"
                                                        className="project-remove-btn"
                                                        onClick={() =>
                                                            handleRemoveMember(
                                                                member._id
                                                            )
                                                        }
                                                        disabled={memberLoading}
                                                    >
                                                        Remove
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="project-empty-members">
                                            <span>👥</span>
                                            <p>No team members added yet.</p>
                                            <small>
                                                Add members to start collaborating.
                                            </small>
                                        </div>
                                    )}
                                </div>
                            </section>
                        </div>

                        <dialog
                            ref={editDialogRef}
                            className={`project-edit-modal${isClosing ? " is-closing" : ""}`}
                            aria-modal="true"
                            aria-labelledby="project-edit-title"
                            aria-describedby="project-edit-description"
                            onAnimationEnd={finishEditorClose}
                            onCancel={(event) => {
                                event.preventDefault();
                                if (!isSaving) {
                                    closeEditor();
                                }
                            }}
                        >
                            <aside className="project-edit-modal__aside">
                                <div className="project-edit-modal__brand">
                                    <span
                                        className="project-edit-modal__brand-mark"
                                        aria-hidden="true"
                                    >
                                        W
                                    </span>
                                    <span>TaskFlow</span>
                                </div>

                                <div className="project-edit-modal__aside-copy">
                                    <span>PROJECT WORKSPACE</span>
                                    <h2>Make every detail count.</h2>
                                    <p>
                                        Keep your project clear, focused, and easy
                                        for the whole team to follow.
                                    </p>
                                </div>

                                <div className="project-edit-modal__preview">
                                    <span>NOW EDITING</span>
                                    <strong>{project.name}</strong>
                                    <span
                                        className={`project-edit-modal__status ${
                                            project.status === "completed"
                                                ? "is-completed"
                                                : "is-active"
                                        }`}
                                    >
                                        {project.status}
                                    </span>
                                </div>
                            </aside>

                            <div className="project-edit-modal__content">
                                <button
                                    type="button"
                                    className="project-edit-modal__close"
                                    onClick={closeEditor}
                                    disabled={isSaving || isClosing}
                                    aria-label="Close edit project dialog"
                                >
                                    <svg viewBox="0 0 20 20" aria-hidden="true">
                                        <path d="m5 5 10 10M15 5 5 15" />
                                    </svg>
                                </button>

                                <div className="project-edit-modal__header">
                                    <span className="project-page-eyebrow">
                                        PROJECT SETTINGS
                                    </span>
                                    <h2 id="project-edit-title">Edit your project</h2>
                                    <p id="project-edit-description">
                                        Update the details your team sees across
                                        this workspace.
                                    </p>
                                </div>

                                {error && (
                                    <div
                                        className="project-alert-error project-edit-modal__error"
                                        role="alert"
                                    >
                                        {error}
                                    </div>
                                )}

                                <form
                                    className="project-edit-form project-edit-modal__form"
                                    onSubmit={handleUpdate}
                                >
                                    <div className="project-edit-modal__fields">
                                        <div className="project-form-group">
                                            <label htmlFor="project-name">
                                                Project name
                                            </label>
                                            <input
                                                autoFocus
                                                id="project-name"
                                                type="text"
                                                name="name"
                                                value={formData.name}
                                                onChange={handleChange}
                                                placeholder="Enter project name"
                                                required
                                            />
                                        </div>

                                        <div className="project-form-group">
                                            <label htmlFor="project-description">
                                                Description
                                            </label>
                                            <textarea
                                                id="project-description"
                                                name="description"
                                                value={formData.description}
                                                onChange={handleChange}
                                                placeholder="Describe this project for your team"
                                                rows="4"
                                            />
                                        </div>
                                    </div>

                                    <div className="project-edit-modal__footer">
                                        <p>
                                            Your changes will be shared with
                                            project members.
                                        </p>
                                        <div className="project-edit-modal__actions">
                                            <button
                                                type="button"
                                                className="task-secondary-btn"
                                                onClick={closeEditor}
                                                disabled={isSaving || isClosing}
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                type="submit"
                                                className="task-primary-btn"
                                                disabled={isSaving || isClosing}
                                            >
                                                {isSaving
                                                    ? (
                                                        <>
                                                            <span
                                                                className="project-edit-modal__save-spinner"
                                                                aria-hidden="true"
                                                            />
                                                            Saving...
                                                        </>
                                                    )
                                                    : "Save changes"}
                                            </button>
                                        </div>
                                    </div>
                                </form>
                            </div>
                        </dialog>
                        </>
                    )}

                </main>
            </div>
        </div>
    );
};

export default ProjectDetails;
