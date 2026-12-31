
import Project from "../models/Project.js";
import Task from "../models/Task.js";

export const getReports = async (req, res) => {
    try {
        const { startDate, endDate, projectId } = req.query;

        // Validate date range
        let dateFilter = {};

        if (startDate || endDate) {
            if (!startDate || !endDate) {
                return res.status(400).json({
                    message: "Both startDate and endDate are required."
                });
            }

            const datePattern = /^\d{4}-\d{2}-\d{2}$/;

            if (
                !datePattern.test(startDate) ||
                !datePattern.test(endDate)
            ) {
                return res.status(400).json({
                    message: "Invalid date format. Use YYYY-MM-DD."
                });
            }

            const start = new Date(`${startDate}T00:00:00.000Z`);
            const end = new Date(`${endDate}T00:00:00.000Z`);

            if (
                Number.isNaN(start.getTime()) ||
                Number.isNaN(end.getTime()) ||
                start.toISOString().slice(0, 10) !== startDate ||
                end.toISOString().slice(0, 10) !== endDate ||
                start > end
            ) {
                return res.status(400).json({
                    message: "Please provide a valid date range."
                });
            }

            // Include the complete end date
            end.setUTCDate(end.getUTCDate() + 1);

            dateFilter = {
                createdAt: {
                    $gte: start,
                    $lt: end
                }
            };
        }

        // Access control: Admin can access all projects
        let projectAccessFilter = {};

        if (req.user.role !== "admin") {
            projectAccessFilter = {
                $or: [
                    { projectManagerId: req.user.id },
                    { memberIds: req.user.id }
                ]
            };
        }

        // Fetch all accessible projects for permission checks
        const accessibleProjects = await Project.find(
            projectAccessFilter
        ).select("_id name projectManagerId memberIds");

        const selectedProject = projectId
            ? accessibleProjects.find(
                (project) => project._id.toString() === projectId
            )
            : null;

        if (projectId && !selectedProject) {
            return res.status(404).json({
                message: "Project not found or not available to this account."
            });
        }

        // Project statistics use the selected date range
        const projectFilter = {
            ...projectAccessFilter,
            ...(projectId ? { _id: projectId } : {}),
            ...dateFilter
        };

        const [
            totalProjects,
            activeProjects,
            completedProjects
        ] = await Promise.all([
            Project.countDocuments(projectFilter),
            Project.countDocuments({
                ...projectFilter,
                status: "active"
            }),
            Project.countDocuments({
                ...projectFilter,
                status: "completed"
            })
        ]);

        // Prepare task access permissions
        let taskAccessFilter = {};

        if (req.user.role !== "admin") {
            const managedProjectIds = accessibleProjects
                .filter(project =>
                    project.projectManagerId.toString() === req.user.id
                )
                .map(project => project._id);

            const memberProjectIds = accessibleProjects
                .filter(project =>
                    project.memberIds.some(
                        memberId => memberId.toString() === req.user.id
                    )
                )
                .map(project => project._id);

            taskAccessFilter = {
                $or: [
                    { projectId: { $in: managedProjectIds } },
                    {
                        projectId: { $in: memberProjectIds },
                        assignedTo: req.user.id
                    }
                ]
            };
        }

        // Task statistics use the selected date range
        const taskFilter = {
            ...taskAccessFilter,
            ...(projectId ? { projectId } : {}),
            ...dateFilter
        };

        const [
            totalTasks,
            todoTasks,
            inProgressTasks,
            completedTasks,
            highPriorityTasks,
            mediumPriorityTasks,
            lowPriorityTasks
        ] = await Promise.all([
            Task.countDocuments(taskFilter),
            Task.countDocuments({
                ...taskFilter,
                status: "todo"
            }),
            Task.countDocuments({
                ...taskFilter,
                status: "in_progress"
            }),
            Task.countDocuments({
                ...taskFilter,
                status: "done"
            }),
            Task.countDocuments({
                ...taskFilter,
                priority: "high"
            }),
            Task.countDocuments({
                ...taskFilter,
                priority: "medium"
            }),
            Task.countDocuments({
                ...taskFilter,
                priority: "low"
            })
        ]);

        // Completion percentage
        const completionPercentage = totalTasks === 0
            ? 0
            : Math.round((completedTasks / totalTasks) * 100);

        return res.status(200).json({
            message: "Reports Retrieved Successfully",
            filters: {
                startDate: startDate || null,
                endDate: endDate || null,
                projectId: projectId || null,
                projectName: selectedProject?.name || null
            },
            report: {
                projects: {
                    total: totalProjects,
                    active: activeProjects,
                    completed: completedProjects
                },
                tasks: {
                    total: totalTasks,
                    todo: todoTasks,
                    inProgress: inProgressTasks,
                    completed: completedTasks
                },
                priorities: {
                    high: highPriorityTasks,
                    medium: mediumPriorityTasks,
                    low: lowPriorityTasks
                },
                completionPercentage
            }
        });

    } catch (error) {
        console.error("Get Reports Error:", error.message);

        return res.status(500).json({
            message: "Something went wrong while generating reports"
        });
    }
};
