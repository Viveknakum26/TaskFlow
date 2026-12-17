
import { useLocation } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";

const pageNames = {
    "/projects": "Projects",
    "/tasks": "My Tasks",
    "/kanban": "Task Board",
    "/team": "Team Members",
    "/reports": "Reports",
    "/settings": "Settings"
};

const ComingSoon = () => {
    const location = useLocation();
    const pageTitle = pageNames[location.pathname] || "Page";

    return (
        <div className="dashboard-layout">
            <Sidebar />

            <div className="dashboard-main">
                <Topbar />

                <main className="dashboard-content">
                    <section className="dashboard-header">
                        <div>
                            <h1>{pageTitle}</h1>
                            <p>Manage your workspace efficiently.</p>
                        </div>
                    </section>

                    <div className="coming-soon-card">
                        <div className="coming-soon-card__icon">
                            🚀
                        </div>

                        <h2 className="coming-soon-card__title">
                            {pageTitle} Coming Soon
                        </h2>

                        <p className="coming-soon-card__description">
                            We are working on this feature.
                            It will be available in an upcoming update.
                        </p>
                    </div>
                </main>
            </div>
        </div>
    );
};

export default ComingSoon;