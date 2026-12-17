
import { useEffect, useState } from "react";

import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import WorkspaceLoader from "../components/WorkspaceLoader";
import { useNavigate } from "react-router-dom";

import {
    getProjects,
    createProject
} from "../services/projectService";

const Projects = () => {
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [showForm, setShowForm] = useState(false);

    const [formData, setFormData] = useState({
        name: "",
        description: ""
    });

    const navigate = useNavigate();

    const loadProjects = async () => {
        try {
            setLoading(true);
            setError("");

            const data = await getProjects();
            setProjects(data);
        } catch (error) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadProjects();
    }, []);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            setError("");
            setSuccess("");

            await createProject(formData);

            setFormData({
                name: "",
                description: ""
            });

            setShowForm(false);
            setSuccess("Project created successfully!");

            await loadProjects();
        } catch (error) {
            setError(error.message);
        }
    };

    return (
        <div className="dashboard-layout">
            <Sidebar />

            <div className="dashboard-main">
                <Topbar />

                <main className="dashboard-content projects-page">

                    <section className="dashboard-header">
                        <div>
                            <h1>Projects</h1>
                            <p>Manage and track all your workspace projects.</p>
                        </div>

                        <button
                            type="button"
                            className={`projects-page__toggle${showForm ? " projects-page__toggle--cancel" : ""}`}
                            onClick={() => setShowForm(!showForm)}
                        >
                            {showForm ? "Cancel" : "+ Create Project"}
                        </button>
                    </section>

                    {success && (
                        <p className="form-success">{success}</p>
                    )}

                    {error && (
                        <p className="form-error">{error}</p>
                    )}

                    {showForm && (
                        <section className="task-form-card project-create-card">
                            <div className="task-section-heading">
                                <div>
                                    <span className="task-page-eyebrow">
                                        PROJECT SETUP
                                    </span>
                                    <h2>Create New Project</h2>
                                </div>
                            </div>

                            <form
                                className="task-create-form"
                                onSubmit={handleSubmit}
                            >
                                <div className="task-form-group">
                                    <label htmlFor="project-name">
                                        Project Name *
                                    </label>
                                    <input
                                        id="project-name"
                                        type="text"
                                        name="name"
                                        value={formData.name}
                                        onChange={handleChange}
                                        placeholder="Enter project name"
                                        required
                                    />
                                </div>

                                <div className="task-form-group">
                                    <label htmlFor="project-description">
                                        Description
                                    </label>
                                    <textarea
                                        id="project-description"
                                        name="description"
                                        value={formData.description}
                                        onChange={handleChange}
                                        placeholder="Describe the project..."
                                        rows="4"
                                    />
                                </div>

                                <div className="task-form-actions">
                                    <button
                                        type="submit"
                                        className="task-primary-btn"
                                    >
                                        Create Project
                                    </button>
                                    <button
                                        type="button"
                                        className="task-secondary-btn"
                                        onClick={() => setShowForm(false)}
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        </section>
                    )}

                    <section className="projects-list-section">
                        <h2>All Projects ({projects.length})</h2>

                        {loading && (
                            <WorkspaceLoader
                                label="Loading projects..."
                                compact
                            />
                        )}

                        {!loading && projects.length === 0 && (
                            <p>No projects found. Create your first project.</p>
                        )}

                        {!loading && projects.length > 0 && (
                            <div className="dashboard-stats projects-list-grid">
                                {projects.map((project) => (
                                    <div
                                        className="dashboard-stat-card"
                                        key={project._id}
                                        onClick={() => navigate(`/projects/${project._id}`)}
                                    >
                                        <h3>{project.name}</h3>

                                        <p>
                                            {project.description ||
                                                "No description available"}
                                        </p>

                                        <div className="project-card__meta">
                                            <span
                                                className={`project-card__status ${
                                                    project.status === "completed"
                                                        ? "is-completed"
                                                        : "is-active"
                                                }`}
                                            >
                                                <span className="project-card__status-indicator" aria-hidden="true" />
                                                <span>Status</span>
                                                <strong>{project.status}</strong>
                                            </span>

                                            <span className="project-card__member-count">
                                                <svg
                                                    className="project-card__team-icon"
                                                    viewBox="0 0 16 16"
                                                    fill="none"
                                                    aria-hidden="true"
                                                >
                                                    <path d="M10.25 6.75a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z" stroke="currentColor" strokeWidth="1.3" />
                                                    <path d="M2.75 13c.3-1.65 1.55-2.5 3.35-2.5h2.05c1.8 0 3.05.85 3.35 2.5M11 5a1.75 1.75 0 0 1 0 3.5m.45 2.1c1.05.3 1.65 1.05 1.85 2.4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                                                </svg>
                                                <span>Team members</span>
                                                <strong>{project.memberIds?.length || 0}</strong>
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>

                </main>
            </div>
        </div>
    );
};

export default Projects;
