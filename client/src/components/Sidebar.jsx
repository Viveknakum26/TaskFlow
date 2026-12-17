
import { NavLink } from "react-router-dom";

const SidebarIcon = ({ type }) => {
    const icons = {
        overview: (
            <>
                <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
                <rect x="13.5" y="3.5" width="7" height="4.5" rx="1.5" />
                <rect x="13.5" y="10.5" width="7" height="10" rx="1.5" />
                <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
            </>
        ),
        projects: (
            <>
                <path d="M3.5 6.5h6l1.5 1.8h9.5v10.2h-17z" />
                <path d="M7.5 12h9m-9 3.5h6" />
            </>
        ),
        tasks: (
            <>
                <rect x="4" y="4" width="16" height="16" rx="3" />
                <path d="m7.5 9.5 1.5 1.5 2.5-2.5m2 1h3m-9 4.5 1.5 1.5 2.5-2.5m2 1h3" />
            </>
        ),
        kanban: (
            <>
                <rect x="3.5" y="4" width="17" height="16" rx="2.5" />
                <path d="M9.2 4.3v15.4m5.6-15.4v15.4M5.5 8h1.7m5.5 0h.8m-7.9 4.2h1.7m5.5 0h.8" />
            </>
        ),
        team: (
            <>
                <circle cx="9" cy="8" r="3" />
                <path d="M3.5 19c.4-3 2.2-4.5 5.5-4.5s5.1 1.5 5.5 4.5m1.3-13.2a3 3 0 0 1 0 5.8m.7 2.9c2.4.4 3.7 1.9 4 4.5" />
            </>
        ),
        reports: (
            <>
                <path d="M4 20h16" />
                <path d="M6.5 16v-4m5 4V7m5 9v-6" />
                <path d="m5.5 9 4-3 3 2 5-5" />
            </>
        ),
        performance: (
            <>
                <path d="M3.5 20h17" />
                <path d="M6 16v-4m6 4V7m6 9V4" />
                <path d="m4.5 9 5-4 4 2 6-5" />
            </>
        ),
        settings: (
            <>
                <path d="M4 6h16M4 12h16M4 18h16" />
                <circle cx="9" cy="6" r="1.7" />
                <circle cx="15" cy="12" r="1.7" />
                <circle cx="8" cy="18" r="1.7" />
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

const Sidebar = () => {
    let currentUser = null;

    try {
        currentUser =
            JSON.parse(localStorage.getItem("user") || "null") ||
            JSON.parse(sessionStorage.getItem("user") || "null");
    } catch {
        currentUser = null;
    }

    const isAdmin = currentUser?.role === "admin";

    const menuItems = [
        {
            name: "Overview",
            path: "/dashboard",
            icon: "overview"
        },
        {
            name: "Projects",
            path: "/projects",
            icon: "projects"
        },
        {
            name: "My Tasks",
            path: "/tasks",
            icon: "tasks"
        },
        {
            name: "Task Board",
            path: "/kanban",
            icon: "kanban"
        },
        {
            name: "Team Members",
            path: "/team",
            icon: "team"
        },
        {
            name: "Employee Performance",
            path: "/performance",
            icon: "performance",
            adminOnly: true
        },
        {
            name: "Reports",
            path: "/reports",
            icon: "reports"
        },
        {
            name: "My Profile",
            path: "/profile",
            icon: "team"
        },
        {
            name: "Settings",
            path: "/settings",
            icon: "settings"
        }
    ];

    const visibleMenuItems = menuItems.filter(
        (item) => !item.adminOnly || isAdmin
    );

    return (
        <aside className="sidebar">
            <div className="sidebar-brand">
                <div className="sidebar-brand__logo">
                    W
                </div>

                <span className="sidebar-brand__name">TaskFlow</span>
            </div>

            <nav className="sidebar-nav">
                <p className="sidebar-nav__label">
                    WORKSPACE
                </p>

                {visibleMenuItems.map((item) => (
                    <NavLink
                        key={item.path}
                        to={item.path}
                        end={item.path === "/dashboard"}
                        className={({ isActive }) =>
                            `sidebar-nav__link ${isActive ? "active" : ""}`
                        }
                    >
                        <span className="sidebar-nav__icon">
                            <SidebarIcon type={item.icon} />
                        </span>

                        <span>{item.name}</span>
                    </NavLink>
                ))}
            </nav>

            <div className="sidebar-footer">
                <p>TaskFlow Workspace</p>
                <span>Manage work. Stay productive.</span>
            </div>
        </aside>
    );
};

export default Sidebar;
