
import { useEffect, useState } from "react";

import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import WorkspaceLoader from "../components/WorkspaceLoader";
import DashboardAnalytics from "../components/DashboardAnalytics.jsx";
import DashboardWork from "../components/DashboardWork.jsx";
import DashboardActions from "../components/DashboardActions.jsx";
import AppSelect from "../components/AppSelect";

import {
    getDashboardStats,
    getDashboardProjects,
    getDashboardMyTasks
} from "../services/dashboardService";

const DashboardStatIcon = ({ type }) => {
    const icons = {
        projects: (
            <>
                <path d="M4 6.5h5.2l1.7 1.8H20v10.2H4z" />
                <path d="M7.5 11.5h9M7.5 15h5.5" />
            </>
        ),
        tasks: (
            <>
                <rect x="4.5" y="4.5" width="15" height="15" rx="3" />
                <path d="m7.5 10 1.5 1.5 2.5-2.5m2 1h2.5m-8.5 5h1m2.5 0h5" />
            </>
        ),
        completed: (
            <>
                <circle cx="12" cy="12" r="8.5" />
                <path d="m8 12.2 2.5 2.5L16.5 9" />
            </>
        ),
        pending: (
            <>
                <circle cx="12" cy="12" r="8.5" />
                <path d="M12 7v5l3.2 2" />
            </>
        )
    };

    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            {icons[type]}
        </svg>
    );
};

const Dashboard = () => {

    const [statistics, setStatistics] = useState(null);
    const [projects, setProjects] = useState([]);
    const [myTasks, setMyTasks] = useState([]);
    const [selectedProject, setSelectedProject] = useState("");

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {

        const loadDashboard = async () => {
            try {
                setLoading(true);
                setError("");

                const [statsResult, projectsResult, tasksResult] =
                    await Promise.allSettled([
                        getDashboardStats({ projectId: selectedProject }),
                        getDashboardProjects(),
                        getDashboardMyTasks(selectedProject)
                    ]);

                const errors = [];

                if (statsResult.status === "fulfilled") {
                    setStatistics(statsResult.value);
                } else {
                    errors.push(
                        `Dashboard statistics: ${statsResult.reason instanceof Error
                            ? statsResult.reason.message
                            : String(statsResult.reason)}`
                    );
                }

                if (projectsResult.status === "fulfilled") {
                    setProjects(projectsResult.value);
                } else {
                    errors.push(
                        `Projects: ${projectsResult.reason instanceof Error
                            ? projectsResult.reason.message
                            : String(projectsResult.reason)}`
                    );
                }

                if (tasksResult.status === "fulfilled") {
                    setMyTasks(tasksResult.value);
                } else {
                    errors.push(
                        `My tasks: ${tasksResult.reason instanceof Error
                            ? tasksResult.reason.message
                            : String(tasksResult.reason)}`
                    );
                }

                setError(errors.join(" "));
            } catch (error) {
                setError(error.message);
            } finally {
                setLoading(false);
            }
        };

        loadDashboard();

    }, [selectedProject]);

    const visibleProjects = selectedProject
        ? projects.filter((project) => String(project._id) === selectedProject)
        : projects;

    const totalProjects = statistics?.projects?.total ?? 0;
    const totalTasks = statistics?.tasks?.total ?? 0;
    const completedTasks = statistics?.tasks?.completed ?? 0;
    const isSelectedProjectComplete = Boolean(
        selectedProject && statistics?.selectedProjectStatus === "completed"
    );
    const completionRate = isSelectedProjectComplete
        ? 100
        : totalTasks > 0
            ? Math.round((completedTasks / totalTasks) * 100)
            : 0;
    const completionSummary = isSelectedProjectComplete
        ? `${visibleProjects[0]?.name || "This project"} is marked complete.`
        : `Your team has completed ${completedTasks} of ${totalTasks} tasks so far. Keep the important work moving forward.`;

    const pendingTasks =
        (statistics?.tasks?.todo ?? 0) +
        (statistics?.tasks?.inProgress ?? 0);

    const summaryCards = [
        {
            label: "Total Projects",
            value: statistics ? totalProjects : "—",
            icon: "projects",
            tone: "blue"
        },
        {
            label: "Total Tasks",
            value: statistics ? totalTasks : "—",
            icon: "tasks",
            tone: "gold"
        },
        {
            label: "Completed Tasks",
            value: statistics ? completedTasks : "—",
            icon: "completed",
            tone: "jade"
        },
        {
            label: "Pending Tasks",
            value: statistics ? pendingTasks : "—",
            icon: "pending",
            tone: "coral"
        }
    ];

    return (
        <div className="dashboard-layout">

            <Sidebar />

            <div className="dashboard-main">

                <Topbar />

                <main className="dashboard-content">

                    <section className="dashboard-header">
                        <div>
                            <h1>Overview</h1>
                            <p>
                                Track your projects, tasks and team performance.
                            </p>
                        </div>
                        <AppSelect
                            id="overview-project-filter"
                            label="Project"
                            className="overview-project-filter"
                            variant="compact"
                            showMarks={false}
                            value={selectedProject}
                            ariaLabel="Filter overview by project"
                            menuTitle="Choose a project"
                            onChange={setSelectedProject}
                            options={[
                                {
                                    value: "",
                                    label: "All Projects",
                                    description: "View the full workspace"
                                },
                                ...projects.map((project) => ({
                                    value: String(project._id),
                                    label: project.name,
                                    description: "View this project"
                                }))
                            ]}
                        />
                    </section>

                    {!loading && statistics && (
                        <section className="dashboard-hero" aria-label="Workspace progress">
                            <div className="dashboard-hero__copy">
                                <span className="dashboard-hero__eyebrow">
                                    <span /> WORKSPACE PULSE
                                </span>
                                <h2>Make room for <em>momentum.</em></h2>
                                <p>{completionSummary}</p>
                                <div className="dashboard-hero__signals">
                                    <span><i className="dashboard-hero__signal-dot dashboard-hero__signal-dot--lime" /> {statistics?.projects?.active ?? 0} active projects</span>
                                    <span><i className="dashboard-hero__signal-dot dashboard-hero__signal-dot--blue" /> {statistics?.tasks?.inProgress ?? 0} in progress</span>
                                </div>
                            </div>
                            <div
                                className="dashboard-hero__visual"
                                aria-label={isSelectedProjectComplete
                                    ? "Selected project is marked complete"
                                    : `${completionRate}% of tasks completed`}
                            >
                                <div className="dashboard-hero__orbit dashboard-hero__orbit--outer" />
                                <div className="dashboard-hero__orbit dashboard-hero__orbit--inner" />
                                <div className="dashboard-hero__ring" style={{ "--completion": `${completionRate}%` }}>
                                    <div className="dashboard-hero__ring-center">
                                        <strong>{completionRate}<small>%</small></strong>
                                        <span>COMPLETED</span>
                                    </div>
                                </div>
                                <span className="dashboard-hero__spark dashboard-hero__spark--one" />
                                <span className="dashboard-hero__spark dashboard-hero__spark--two" />
                            </div>
                        </section>
                    )}

                    {loading && (
                        <WorkspaceLoader label="Loading dashboard..." />
                    )}

                    {error && (
                        <p className="form-error">{error}</p>
                    )}

                    {!loading && (
                        <>
                            <section className="dashboard-stats">
                                {summaryCards.map((card) => (
                                    <div
                                        className={`dashboard-stat-card dashboard-stat-card--${card.tone}`}
                                        key={card.label}
                                    >
                                        <div className="dashboard-stat-card__top">
                                            <span>{card.label}</span>
                                            <span className="dashboard-stat-card__icon">
                                                <DashboardStatIcon type={card.icon} />
                                            </span>
                                        </div>
                                        <h2>{card.value}</h2>
                                    </div>
                                ))}
                            </section>

                            <DashboardActions />

                            {statistics && (
                                <DashboardAnalytics statistics={statistics} />
                            )}

                            <DashboardWork
                                projects={visibleProjects}
                                tasks={myTasks}
                            />
                        </>
                    )}

                </main>

            </div>

        </div>
    );
};

export default Dashboard;
