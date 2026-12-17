
import { useCallback, useEffect, useMemo, useState } from "react";

import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import WorkspaceLoader from "../components/WorkspaceLoader";
import AppSelect from "../components/AppSelect";

import {
    getUsers,
    getMyProjectTeams
} from "../services/userService";

const Team = () => {
    const [users, setUsers] = useState([]);
    const [teams, setTeams] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [roleFilter, setRoleFilter] = useState("all");
    const [projectFilter, setProjectFilter] = useState("all");

    const currentUser =
        JSON.parse(localStorage.getItem("user") || "null") ||
        JSON.parse(sessionStorage.getItem("user") || "null");

    const isAdmin = currentUser?.role === "admin";

    const fetchTeamData = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            if (isAdmin) {
                const data = await getUsers();
                setUsers(data);
            } else {
                const data = await getMyProjectTeams();
                setTeams(data);
            }
        } catch (err) {
            setError(err.message || "Unable to load team members.");
        } finally {
            setLoading(false);
        }
    }, [isAdmin]);

    useEffect(() => {
        fetchTeamData();
    }, [fetchTeamData]);

    const filteredUsers = useMemo(() => {
        return users.filter((user) => {
            const searchText = search.toLowerCase();

            const matchesSearch =
                user.name?.toLowerCase().includes(searchText) ||
                user.email?.toLowerCase().includes(searchText);

            const matchesRole =
                roleFilter === "all" || user.role === roleFilter;

            return matchesSearch && matchesRole;
        });
    }, [users, search, roleFilter]);

    const filteredTeams = useMemo(() => {
        return teams
            .filter((team) =>
                projectFilter === "all" ||
                team.projectId === projectFilter
            )
            .map((team) => ({
                ...team,
                members: team.members.filter((member) => {
                    const searchText = search.toLowerCase();

                    const matchesSearch =
                        member.name?.toLowerCase().includes(searchText) ||
                        member.email?.toLowerCase().includes(searchText);

                    const matchesRole =
                        roleFilter === "all" ||
                        member.role === roleFilter;

                    return matchesSearch && matchesRole;
                })
            }));
    }, [teams, search, roleFilter, projectFilter]);

    const adminCount = users.filter(
        (user) => user.role === "admin"
    ).length;

    const memberCount = users.filter(
        (user) => user.role === "member"
    ).length;

    const totalProjectMembers = teams.reduce(
        (total, team) => total + team.members.length,
        0
    );

    const getInitials = (name) =>
        name
            ?.trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part.charAt(0).toUpperCase())
            .join("") || "U";

    const formatDate = (date) => {
        if (!date) return "—";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) return "—";

        return parsedDate.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    return (
        <div className="dashboard-layout team-layout">
            <Sidebar />

            <div className="dashboard-main">
                <Topbar />

                <main className="dashboard-content team-page">
                    <section className="dashboard-header team-header">
                        <div>
                            <span className="team-eyebrow">
                                {isAdmin
                                    ? "WORKSPACE DIRECTORY"
                                    : "MY PROJECT TEAMS"}
                            </span>

                            <h1>Team Members</h1>

                            <p>
                                {isAdmin
                                    ? "View and manage people across your workspace."
                                    : "Meet the people working with you across your projects."}
                            </p>
                        </div>

                        <button
                            type="button"
                            className="team-refresh-btn"
                            onClick={fetchTeamData}
                            disabled={loading}
                        >
                            {loading ? "Refreshing..." : "Refresh"}
                        </button>
                    </section>

                    {loading ? (
                        <WorkspaceLoader label="Loading team members..." />
                    ) : error ? (
                        <div className="team-state-card team-error">
                            <h2>Unable to load team</h2>
                            <p>{error}</p>

                            <button
                                type="button"
                                className="team-refresh-btn"
                                onClick={fetchTeamData}
                            >
                                Try Again
                            </button>
                        </div>
                    ) : isAdmin ? (
                        <>
                            <section className="team-stats-grid">
                                <article className="team-stat-card">
                                    <span>Total Users</span>
                                    <strong>{users.length}</strong>
                                    <small>Registered accounts</small>
                                </article>

                                <article className="team-stat-card">
                                    <span>Administrators</span>
                                    <strong>{adminCount}</strong>
                                    <small>Workspace administrators</small>
                                </article>

                                <article className="team-stat-card">
                                    <span>Team Members</span>
                                    <strong>{memberCount}</strong>
                                    <small>Registered members</small>
                                </article>
                            </section>

                            <section className="team-directory">
                                <div className="team-directory-header">
                                    <div>
                                        <h2>Workspace Directory</h2>
                                        <p>
                                            {filteredUsers.length} of {users.length} users
                                        </p>
                                    </div>

                                    <div className="team-filters">
                                        <input
                                            type="search"
                                            placeholder="Search name or email..."
                                            value={search}
                                            onChange={(e) => setSearch(e.target.value)}
                                            aria-label="Search team members"
                                        />

                                        <AppSelect
                                            id="team-role-filter"
                                            variant="compact"
                                            showMarks={false}
                                            value={roleFilter}
                                            ariaLabel="Filter by role"
                                            menuTitle="Filter by role"
                                            onChange={setRoleFilter}
                                            options={[
                                                { value: "all", label: "All Roles" },
                                                { value: "admin", label: "Admin" },
                                                { value: "member", label: "Member" }
                                            ]}
                                        />
                                    </div>
                                </div>

                                {filteredUsers.length === 0 ? (
                                    <div className="team-empty-state">
                                        <h3>No team members found</h3>
                                        <p>
                                            Try changing your search or role filter.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="team-table-wrapper">
                                        <table className="team-table">
                                            <thead>
                                                <tr>
                                                    <th>Member</th>
                                                    <th>Email Address</th>
                                                    <th>Role</th>
                                                    <th>Joined</th>
                                                </tr>
                                            </thead>

                                            <tbody>
                                                {filteredUsers.map((user) => (
                                                    <tr key={user._id}>
                                                        <td>
                                                            <div className="team-member-cell">
                                                                <span className="team-avatar">
                                                                    {getInitials(user.name)}
                                                                </span>
                                                                <strong>{user.name}</strong>
                                                            </div>
                                                        </td>
                                                        <td>{user.email}</td>
                                                        <td>
                                                            <span className={`team-role-badge team-role-${user.role}`}>
                                                                {user.role === "admin"
                                                                    ? "Administrator"
                                                                    : "Member"}
                                                            </span>
                                                        </td>
                                                        <td>{formatDate(user.createdAt)}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </section>
                        </>
                    ) : (
                        <>
                            <section className="team-stats-grid">
                                <article className="team-stat-card">
                                    <span>My Projects</span>
                                    <strong>{teams.length}</strong>
                                    <small>Projects you belong to</small>
                                </article>

                                <article className="team-stat-card">
                                    <span>Project Teams</span>
                                    <strong>{totalProjectMembers}</strong>
                                    <small>Team memberships across projects</small>
                                </article>

                                <article className="team-stat-card">
                                    <span>Team Members</span>
                                    <strong>
                                        {new Set(
                                            teams.flatMap((team) =>
                                                team.members.map((member) => member.id)
                                            )
                                        ).size}
                                    </strong>
                                    <small>Unique people in your projects</small>
                                </article>
                            </section>

                            {teams.length === 0 ? (
                                <div className="team-state-card">
                                    <h2>No Project Teams Yet</h2>
                                    <p>
                                        You are not currently assigned to any project.
                                        Once you are added to a project, its team will
                                        appear here.
                                    </p>
                                </div>
                            ) : (
                                <>
                                    <section className="team-directory team-directory--member">
                                        <div className="team-directory-header">
                                            <div>
                                                <h2>My Project Teams</h2>
                                                <p>
                                                    {filteredTeams.length} of {teams.length} projects
                                                </p>
                                            </div>

                                            <div className="team-filters">
                                                <input
                                                    type="search"
                                                    placeholder="Search team member..."
                                                    value={search}
                                                    onChange={(e) => setSearch(e.target.value)}
                                                    aria-label="Search project team members"
                                                />

                                                <AppSelect
                                                    id="member-team-role-filter"
                                                    variant="compact"
                                                    showMarks={false}
                                                    value={roleFilter}
                                                    ariaLabel="Filter by role"
                                                    menuTitle="Filter by role"
                                                    onChange={setRoleFilter}
                                                    options={[
                                                        { value: "all", label: "All Roles" },
                                                        { value: "admin", label: "Admin" },
                                                        { value: "member", label: "Member" }
                                                    ]}
                                                />

                                                <AppSelect
                                                    id="member-project-filter"
                                                    variant="compact"
                                                    showMarks={false}
                                                    value={projectFilter}
                                                    ariaLabel="Filter by project"
                                                    menuTitle="Filter by project"
                                                    onChange={setProjectFilter}
                                                    options={[
                                                        { value: "all", label: "All My Projects" },
                                                        ...teams.map((team) => ({
                                                            value: team.projectId,
                                                            label: team.projectName
                                                        }))
                                                    ]}
                                                />
                                            </div>
                                        </div>

                                        {filteredTeams.length === 0 ? (
                                            <div className="team-empty-state">
                                                <h3>No matching projects found</h3>
                                                <p>
                                                    Try changing your search or filters.
                                                </p>
                                            </div>
                                        ) : (
                                            <div className="member-project-teams">
                                                {filteredTeams.map((team) => (
                                                    <article
                                                        className="member-project-card"
                                                        key={team.projectId}
                                                    >
                                                        <div className="member-project-card-header">
                                                            <div>
                                                                <span className="team-eyebrow">
                                                                    PROJECT TEAM
                                                                </span>
                                                                <h3>{team.projectName}</h3>
                                                                <p>
                                                                    {team.members.length} matching team members
                                                                </p>
                                                            </div>
                                                            <span className="member-project-icon">
                                                                <span aria-hidden="true">♧</span>
                                                            </span>
                                                        </div>

                                                        {team.members.length === 0 ? (
                                                            <div className="team-empty-state">
                                                                No members match your filters.
                                                            </div>
                                                        ) : (
                                                            <div className="team-table-wrapper">
                                                                <table className="team-table">
                                                                    <thead>
                                                                        <tr>
                                                                            <th>Team Member</th>
                                                                            <th>Email Address</th>
                                                                            <th>Role</th>
                                                                        </tr>
                                                                    </thead>
                                                                    <tbody>
                                                                        {team.members.map((member) => (
                                                                            <tr key={member.id}>
                                                                                <td>
                                                                                    <div className="team-member-cell">
                                                                                        <span className="team-avatar">
                                                                                            {getInitials(member.name)}
                                                                                        </span>
                                                                                        <strong>
                                                                                            {member.name}
                                                                                            {member.id === currentUser?.id && (
                                                                                                <small className="team-you-label">
                                                                                                    You
                                                                                                </small>
                                                                                            )}
                                                                                        </strong>
                                                                                    </div>
                                                                                </td>
                                                                                <td>{member.email}</td>
                                                                                <td>
                                                                                    <span className={`team-role-badge team-role-${member.role}`}>
                                                                                        {member.isProjectManager
                                                                                            ? "Project Manager"
                                                                                            : member.role === "admin"
                                                                                                ? "Administrator"
                                                                                                : "Member"}
                                                                                    </span>
                                                                                </td>
                                                                            </tr>
                                                                        ))}
                                                                    </tbody>
                                                                </table>
                                                            </div>
                                                        )}
                                                    </article>
                                                ))}
                                            </div>
                                        )}
                                    </section>
                                </>
                            )}
                        </>
                    )}
                </main>
            </div>
        </div>
    );
};

export default Team;
