
const DashboardWork = ({ projects = [], tasks = [] }) => {

    const getProjectName = (projectId) => {
        if (!projectId) return "General";

        if (typeof projectId === "object") {
            return projectId.name || "Project";
        }

        const project = projects.find(
            (item) => item._id === projectId
        );

        return project?.name || "Project";
    };

    const formatDate = (date) => {
        if (!date) return "No due date";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short"
        });
    };

    const getProjectStatus = (status) => {
        return status === "completed" ? "Completed" : "Active";
    };

    const getTaskStatus = (status) => {
        const statusLabels = {
            todo: "To Do",
            in_progress: "In Progress",
            done: "Completed"
        };

        return statusLabels[status] || status || "Pending";
    };

    return (
        <section className="dashboard-work-grid">

            {/* RECENT PROJECTS */}

            <div className="work-card">

                <div className="work-card__header">
                    <div>
                        <h2>Recent Projects</h2>
                        <p>Your workspace projects</p>
                    </div>

                    <span className="work-card__count">
                        {projects.length} Projects
                    </span>
                </div>

                <div className="recent-project-list">

                    {projects.length > 0 ? (
                        projects.slice(0, 3).map((project) => (

                            <div
                                className="recent-project"
                                key={project._id}
                            >

                                <div className="recent-project__top">

                                    <div>
                                        <h3>{project.name}</h3>
                                        <p>
                                            {project.description || "No description available"}
                                        </p>
                                    </div>

                                    <span className={
                                        `project-status ${
                                            project.status === "completed"
                                                ? "project-status--completed"
                                                : "project-status--active"
                                        }`
                                    }>
                                        {getProjectStatus(project.status)}
                                    </span>

                                </div>

                            </div>

                        ))
                    ) : (
                        <p>No projects available yet.</p>
                    )}

                </div>

            </div>

            {/* MY TASKS */}

            <div className="work-card">

                <div className="work-card__header">
                    <div>
                        <h2>My Tasks</h2>
                        <p>Tasks assigned to you</p>
                    </div>

                    <span className="work-card__count">
                        {tasks.length} Tasks
                    </span>
                </div>

                <div className="my-task-list">

                    {tasks.length > 0 ? (
                        tasks.slice(0, 3).map((task) => (

                            <div
                                className="my-task-item"
                                key={task._id}
                            >

                                <div className="my-task-item__main">

                                    <div>
                                        <h3>{task.title}</h3>
                                        <p>
                                            {getProjectName(task.projectId)}
                                        </p>
                                    </div>

                                    <span className={
                                        `task-priority task-priority--${task.priority?.toLowerCase() || "low"}`
                                    }>
                                        {task.priority || "Low"}
                                    </span>

                                </div>

                                <div className="my-task-item__footer">
                                    <span className={`task-status-label task-status-label--${task.status || "todo"}`}>
                                        {getTaskStatus(task.status)}
                                    </span>

                                    <strong>
                                        {formatDate(task.dueDate)}
                                    </strong>
                                </div>

                            </div>

                        ))
                    ) : (
                        <p>No tasks assigned to you yet.</p>
                    )}

                </div>

            </div>

        </section>
    );
};

export default DashboardWork;
