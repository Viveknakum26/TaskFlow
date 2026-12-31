
import Project from "../models/Project.js";
import Task from "../models/Task.js";

export const getDashboardStats = async (req, res) => {
    try {
        const { projectId } = req.query;
        let projectFilter = {};

        // Admin can access all projects
        if (req.user.role !== "admin") {
            projectFilter = {
                $or: [
                    { projectManagerId: req.user.id },
                    { memberIds: req.user.id }
                ]
            };
        }

        if (projectId) {
            projectFilter = {
                $and: [projectFilter, { _id: projectId }]
            };
        }

        // Get accessible projects
        const projects = await Project.find(projectFilter)
            .select("_id memberIds projectManagerId status");

        const projectIds = projects.map(project => project._id);

        if (projectId && projectIds.length === 0) {
            return res.status(404).json({ message: "Project Not Found" });
        }

        // Prepare Task Filter
        let taskFilter = {};

        if (req.user.role === "admin" && projectId) {
            taskFilter = { projectId: { $in: projectIds } };
        }

        if (req.user.role !== "admin") {
            const managedProjectIds = projects
                .filter(project =>
                    project.projectManagerId.toString() === req.user.id
                )
                .map(project => project._id);

            const memberProjectIds = projects
                .filter(project =>
                    project.memberIds.some(
                        memberId => memberId.toString() === req.user.id
                    )
                )
                .map(project => project._id);

            taskFilter = {
                $or: [
                    { projectId: { $in: managedProjectIds } },
                    {
                        projectId: { $in: memberProjectIds },
                        assignedTo: req.user.id
                    }
                ]
            };
        }

        // Project Statistics
        const totalProjects = projects.length;

        const activeProjects = await Project.countDocuments({
            _id: { $in: projectIds },
            status: "active"
        });

        const completedProjects = await Project.countDocuments({
            _id: { $in: projectIds },
            status: "completed"
        });

        // Additional Task Filters
        const myAssignedTaskFilter = {
            ...taskFilter,
            assignedTo: req.user.id
        };

        const overdueTaskFilter = {
            ...taskFilter,
            dueDate: { $lt: new Date() },
            status: { $ne: "done" }
        };

        // Task Statistics
        const [
            totalTasks,
            todoTasks,
            inProgressTasks,
            completedTasks,
            highPriorityTasks,
            mediumPriorityTasks,
            lowPriorityTasks,
            myAssignedTasks,
            overdueTasks
        ] = await Promise.all([
            Task.countDocuments(taskFilter),
            Task.countDocuments({ ...taskFilter, status: "todo" }),
            Task.countDocuments({ ...taskFilter, status: "in_progress" }),
            Task.countDocuments({ ...taskFilter, status: "done" }),
            Task.countDocuments({ ...taskFilter, priority: "high" }),
            Task.countDocuments({ ...taskFilter, priority: "medium" }),
            Task.countDocuments({ ...taskFilter, priority: "low" }),
            Task.countDocuments(myAssignedTaskFilter),
            Task.countDocuments(overdueTaskFilter)
        ]);

        // Team Members Count
        const teamUserIds = new Set();

        projects.forEach(project => {
            teamUserIds.add(project.projectManagerId.toString());

            project.memberIds.forEach(memberId => {
                teamUserIds.add(memberId.toString());
            });
        });

        const teamMembers = teamUserIds.size;

        return res.status(200).json({
            message: "Dashboard Statistics Retrieved Successfully",
            statistics: {
                projects: {
                    total: totalProjects,
                    active: activeProjects,
                    completed: completedProjects
                },
                selectedProjectStatus: projectId
                    ? projects[0]?.status || null
                    : null,
                tasks: {
                    total: totalTasks,
                    todo: todoTasks,
                    inProgress: inProgressTasks,
                    completed: completedTasks,
                    myAssigned: myAssignedTasks,
                    overdue: overdueTasks
                },
                priorities: {
                    high: highPriorityTasks,
                    medium: mediumPriorityTasks,
                    low: lowPriorityTasks
                },
                teamMembers
            }
        });

    } catch (error) {
        console.error("Dashboard Stats Error:", error.message);

        return res.status(500).json({
            message: "Something went wrong while retrieving dashboard statistics"
        });
    }
};
