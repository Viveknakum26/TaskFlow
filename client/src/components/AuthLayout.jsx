import { Link } from "react-router-dom";

const icons = {
    login: (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 3.5 14 9l5.5 2-5.5 2-2 5.5L10 13l-5.5-2L10 9l2-5.5Z" fill="currentColor" />
            <path d="m19 15 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z" fill="currentColor" opacity=".55" />
        </svg>
    ),
    email: (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="3.5" y="5.5" width="17" height="13" rx="3" stroke="currentColor" strokeWidth="1.6" />
            <path d="m5 7 7 5.5L19 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    ),
    key: (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="5" y="10" width="14" height="10" rx="3" stroke="currentColor" strokeWidth="1.6" />
            <path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
    ),
    register: (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M15.5 20v-1.5a3.5 3.5 0 0 0-3.5-3.5H7a3.5 3.5 0 0 0-3.5 3.5V20" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            <circle cx="9.5" cy="7.5" r="3.5" stroke="currentColor" strokeWidth="1.6" />
            <path d="M19 8v6m-3-3h6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
    )
};

const AuthLayout = ({ title, description, icon = "login", children }) => (
    <main className="auth-page">
        <div className="auth-shell">
            <aside className="auth-showcase">
                <img
                    className="auth-showcase__image"
                    src="/taskflow-login-hero.jpg"
                    alt=""
                    aria-hidden="true"
                />
                <Link className="auth-brand" to="/login" aria-label="TaskFlow home">
                    <span className="auth-brand__mark" aria-hidden="true">
                        W
                    </span>
                    <span className="auth-brand__name">TaskFlow</span>
                </Link>

                <div className="auth-showcase__copy">
                    <p className="auth-eyebrow"><span /> ONE SHARED SPACE FOR YOUR TEAM</p>
                    <h2>Bring work<br /><span>into focus.</span></h2>
                    <p className="auth-showcase__description">
                        Projects, tasks and people in one clear place to plan and move forward.
                    </p>
                </div>

                <div className="auth-showcase__footer">
                    <span>One shared view. Clear next steps.</span>
                    <span className="auth-showcase__footer-mark">TASKFLOW&nbsp; / &nbsp;EST. 2024</span>
                </div>
            </aside>

            <section className="auth-content">
                <div className="auth-content__top">
                    <span className="auth-secure"><i /> PRIVATE &amp; SECURE</span>
                </div>

                <section className="auth-card">
                    {icon === "login" ? (
                        <p className="auth-card__eyebrow">
                            <span aria-hidden="true" />
                            YOUR TASKFLOW WORKSPACE
                        </p>
                    ) : (
                        <div className="auth-card__icon">{icons[icon]}</div>
                    )}
                    <header className="auth-card__header">
                        <h1 className="auth-card__title">{title}</h1>
                        <p className="auth-card__description">{description}</p>
                    </header>
                    {children}
                </section>

                <p className="auth-content__footer">A little more focus. A lot more possibility.</p>
            </section>
        </div>
    </main>
);

export default AuthLayout;
