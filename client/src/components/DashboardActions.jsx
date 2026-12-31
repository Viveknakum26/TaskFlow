
import { useNavigate } from "react-router-dom";

const DashboardActionIcon = ({ type }) => {
    const icons = {
        project: (
            <>
                <path d="M3.5 6.5h5l1.5 1.7h10v9.3h-16.5z" />
                <path d="M12 12.2v4.1m-2.05-2.05h4.1" />
            </>
        ),
        task: (
            <>
                <circle cx="12" cy="12" r="8.2" />
                <path d="m8.3 12.1 2.4 2.4 5-5.2" />
            </>
        ),
        kanban: (
            <>
                <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
                <path d="M9.2 4.8v14.4m5.6-14.4v14.4M5.5 8h1.7m5.5 0h.8m-7.9 4.1h1.7m5.5 0h.8" />
            </>
        ),
        reports: (
            <>
                <path d="M4 19.5h16" />
                <path d="M6.5 16v-4m5 4V7m5 9v-6" />
                <path d="m5.5 9 4-3 3 2 5-5" />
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

const DashboardArrowIcon = () => (
    <svg
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
    >
        <path d="M3.5 10h12m-4.5-4.5L15.5 10 11 14.5" />
    </svg>
);

const DashboardActions = () => {

    const navigate = useNavigate();

    const actions = [
        {
            title: "Create Project",
            description: "Start a new project workspace",
            icon: "project",
            tone: "blue",
            path: "/projects"
        },
        {
            title: "Task List",
            description: "View and track workspace tasks",
            icon: "task",
            tone: "gold",
            path: "/tasks"
        },
        {
            title: "Task Board",
            description: "Manage your task workflow",
            icon: "kanban",
            tone: "jade",
            path: "/kanban"
        },
        {
            title: "View Reports",
            description: "Explore productivity insights",
            icon: "reports",
            tone: "plum",
            path: "/reports"
        }
    ];

    return (
        <section className="dashboard-actions">

            <div className="dashboard-actions__heading">
                <div>
                    <h2>Quick Actions</h2>
                    <p>Access your frequently used workspace tools.</p>
                </div>
            </div>

            <div className="dashboard-actions__grid">

                {actions.map((action) => (

                    <button
                        type="button"
                        className={`dashboard-action-card dashboard-action-card--${action.tone}`}
                        key={action.title}
                        onClick={() => navigate(action.path)}
                    >

                        <span className="dashboard-action-card__icon">
                            <DashboardActionIcon type={action.icon} />
                        </span>

                        <span className="dashboard-action-card__content">
                            <strong>{action.title}</strong>
                            <small>{action.description}</small>
                        </span>

                        <span className="dashboard-action-card__arrow">
                            <DashboardArrowIcon />
                        </span>

                    </button>

                ))}

            </div>

        </section>
    );
};

export default DashboardActions;
