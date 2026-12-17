
import {
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    Tooltip,
    Legend,
    Label,
    LabelList,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid
} from "recharts";

const AnalyticsIcon = ({ type }) => {
    const icons = {
        distribution: (
            <>
                <path d="M12 3.5v8.5h8.5" />
                <path d="M19.8 14a8 8 0 1 1-9.8-10.2" />
            </>
        ),
        priority: (
            <>
                <path d="M4 19.5h16" />
                <path d="M6.5 16v-4m5 4V8m5 8v-6" />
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

const DashboardAnalytics = ({ statistics }) => {

    const taskStatusData = [
        { name: "Completed", value: statistics?.tasks?.completed ?? 0 },
        { name: "In Progress", value: statistics?.tasks?.inProgress ?? 0 },
        { name: "To Do", value: statistics?.tasks?.todo ?? 0 }
    ];
    const taskTotal = taskStatusData.reduce(
        (total, task) => total + task.value,
        0
    );

    const priorityData = [
        { name: "High", tasks: statistics?.priorities?.high ?? 0 },
        { name: "Medium", tasks: statistics?.priorities?.medium ?? 0 },
        { name: "Low", tasks: statistics?.priorities?.low ?? 0 }
    ];

    const projectData = [
        { name: "Active", value: statistics?.projects?.active ?? 0 },
        { name: "Completed", value: statistics?.projects?.completed ?? 0 }
    ];

    const workloadData = [
        {
            name: "My Assigned",
            value: statistics?.tasks?.myAssigned ?? 0
        },
        {
            name: "Overdue",
            value: statistics?.tasks?.overdue ?? 0
        },
        {
            name: "Team Members",
            value: statistics?.teamMembers ?? 0
        }
    ];

    const chartColors = [
        "var(--chart-jade)",
        "var(--chart-champagne)",
        "var(--chart-blue)"
    ];
    const priorityColors = [
        "url(#priority-high-gradient)",
        "url(#priority-medium-gradient)",
        "url(#priority-low-gradient)"
    ];
    const projectColors = [
        "var(--chart-jade)",
        "var(--chart-champagne)"
    ];

    return (
        <section className="dashboard-analytics">

            <div className="analytics-chart-grid">

                {/* TASK DISTRIBUTION */}

                <div className="analytics-card">

                    <div className="analytics-card__header">
                        <div className="analytics-card__heading">
                            <span className="analytics-card__icon analytics-card__icon--distribution">
                                <AnalyticsIcon type="distribution" />
                            </span>
                            <div>
                                <h2>Task Distribution</h2>
                                <p>Overview of your task status</p>
                            </div>
                        </div>

                        <span className="analytics-card__tag">
                            All Tasks
                        </span>
                    </div>

                    <div className="analytics-donut">

                        <ResponsiveContainer width="100%" height="100%">

                            <PieChart>
                                <Pie
                                    data={taskStatusData}
                                    dataKey="value"
                                    nameKey="name"
                                    cx="50%"
                                    cy="50%"
                                    innerRadius="62%"
                                    outerRadius="84%"
                                    paddingAngle={3}
                                    stroke="var(--dash-card)"
                                    strokeWidth={3}
                                >
                                    {taskStatusData.map((entry, index) => (
                                        <Cell
                                            key={entry.name}
                                            fill={chartColors[index]}
                                        />
                                    ))}
                                    <Label
                                        position="center"
                                        content={({ viewBox }) => {
                                            if (
                                                !viewBox ||
                                                viewBox.cx == null ||
                                                viewBox.cy == null
                                            ) {
                                                return null;
                                            }

                                            return (
                                                <g className="analytics-donut__center">
                                                    <text
                                                        x={viewBox.cx}
                                                        y={viewBox.cy - 3}
                                                        textAnchor="middle"
                                                        className="analytics-donut__value"
                                                    >
                                                        {taskTotal}
                                                    </text>
                                                    <text
                                                        x={viewBox.cx}
                                                        y={viewBox.cy + 16}
                                                        textAnchor="middle"
                                                        className="analytics-donut__label"
                                                    >
                                                        TOTAL TASKS
                                                    </text>
                                                </g>
                                            );
                                        }}
                                    />
                                </Pie>

                                <Tooltip cursor={false} />

                                <Legend
                                    verticalAlign="bottom"
                                    iconType="circle"
                                />
                            </PieChart>

                        </ResponsiveContainer>

                    </div>

                </div>

                {/* PRIORITY BREAKDOWN */}

                <div className="analytics-card">

                    <div className="analytics-card__header">
                        <div className="analytics-card__heading">
                            <span className="analytics-card__icon analytics-card__icon--priority">
                                <AnalyticsIcon type="priority" />
                            </span>
                            <div>
                                <h2>Priority Breakdown</h2>
                                <p>Tasks by priority level</p>
                            </div>
                        </div>

                        <span className="analytics-card__tag">
                            All Tasks
                        </span>
                    </div>

                    <div className="analytics-bar">

                        <ResponsiveContainer width="100%" height="100%">

                            <BarChart data={priorityData} margin={{ top: 18, right: 8, left: -12, bottom: 4 }}>
                                <defs>
                                    <linearGradient id="priority-high-gradient" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="var(--chart-coral)" />
                                        <stop offset="100%" stopColor="var(--chart-coral)" stopOpacity={0.58} />
                                    </linearGradient>
                                    <linearGradient id="priority-medium-gradient" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="var(--chart-champagne)" />
                                        <stop offset="100%" stopColor="var(--chart-champagne)" stopOpacity={0.58} />
                                    </linearGradient>
                                    <linearGradient id="priority-low-gradient" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="var(--chart-jade)" />
                                        <stop offset="100%" stopColor="var(--chart-jade)" stopOpacity={0.58} />
                                    </linearGradient>
                                </defs>

                                <CartesianGrid
                                    strokeDasharray="4 5"
                                    vertical={false}
                                    stroke="var(--chart-grid)"
                                />

                                <XAxis
                                    dataKey="name"
                                    tickLine={false}
                                    axisLine={false}
                                    tickMargin={10}
                                    tick={{ fill: "var(--chart-axis)", fontSize: 11 }}
                                />

                                <YAxis
                                    allowDecimals={false}
                                    width={30}
                                    tickLine={false}
                                    axisLine={false}
                                    tick={{ fill: "var(--chart-axis)", fontSize: 10 }}
                                />

                                <Tooltip
                                    cursor={{
                                        fill: "rgba(var(--dash-gold-rgb), 0.08)"
                                    }}
                                />

                                <Bar
                                    dataKey="tasks"
                                    name="Tasks"
                                    maxBarSize={54}
                                    radius={[9, 9, 3, 3]}
                                >
                                    {priorityData.map((entry, index) => (
                                        <Cell
                                            key={entry.name}
                                            fill={priorityColors[index]}
                                        />
                                    ))}
                                    <LabelList
                                        dataKey="tasks"
                                        position="top"
                                        offset={9}
                                        fill="var(--chart-axis)"
                                        fontSize={11}
                                        fontWeight={700}
                                    />
                                </Bar>

                            </BarChart>

                        </ResponsiveContainer>

                    </div>

                </div>

            </div>

            <div className="analytics-info-grid">

                {/* PROJECT OVERVIEW */}

                <div className="analytics-card">

                    <div className="analytics-card__header">
                        <div>
                            <h2>Project Overview</h2>
                            <p>Current project status</p>
                        </div>
                    </div>

                    <div className="project-progress-list">

                        {projectData.map((project, index) => (

                            <div
                                className="project-progress-item"
                                key={project.name}
                            >

                                <div className="project-progress-item__info">
                                    <span>{project.name}</span>
                                    <strong>{project.value}</strong>
                                </div>

                                <div className="project-progress-track">
                                    <div
                                        className="project-progress-fill"
                                        style={{
                                            width: `${
                                                statistics.projects.total > 0
                                                    ? (project.value / statistics.projects.total) * 100
                                                    : 0
                                            }%`,
                                            background: projectColors[index]
                                        }}
                                    />
                                </div>

                            </div>

                        ))}

                    </div>

                </div>

                {/* WORKLOAD OVERVIEW */}

                <div className="analytics-card">

                    <div className="analytics-card__header">
                        <div>
                            <h2>Workload Overview</h2>
                            <p>Your current workspace workload</p>
                        </div>
                    </div>

                    <div className="activity-list">

                        {workloadData.map((item) => (

                            <div
                                className="activity-item"
                                key={item.name}
                            >

                                <div className="activity-indicator" />

                                <div className="activity-item__content">
                                    <strong>{item.name}</strong>
                                    <p>{item.value} {item.name === "Team Members" ? "members" : "tasks"}</p>
                                </div>

                            </div>

                        ))}

                    </div>

                </div>

            </div>

        </section>
    );
};

export default DashboardAnalytics;
