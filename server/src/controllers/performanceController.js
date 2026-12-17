
import User from "../models/User.js";
import Task from "../models/Task.js";
import Project from "../models/Project.js";
import { isTaskAssignedTo } from "../utils/taskAssignees.js";

export const getEmployeePerformance = async (req, res) => {
    try {
        const { projectId, employeeId } = req.query;

        // Get projects based on optional project filter
        let projects;

        if (projectId) {
            const project = await Project.findById(projectId)
                .select("_id projectManagerId memberIds");

            if (!project) {
                return res.status(404).json({
                    message: "Project Not Found"
                });
            }

            projects = [project];
        } else {
            projects = await Project.find()
                .select("_id projectManagerId memberIds");
        }

        // Collect unique team member IDs
        const userIds = new Set();

        projects.forEach(project => {
            userIds.add(project.projectManagerId.toString());

            project.memberIds.forEach(memberId => {
                userIds.add(memberId.toString());
            });
        });

        // Employee filter
        if (employeeId) {
            const employee = await User.findById(employeeId)
                .select("name email role");

            if (!employee || !userIds.has(employeeId)) {
                return res.status(404).json({
                    message: "Employee Not Found In Accessible Projects"
                });
            }

            // Keep only the selected employee
            userIds.clear();
            userIds.add(employeeId);
        }

        // Get team members
        const users = await User.find({
            _id: { $in: [...userIds] }
        })
            .select("name email role")
            .sort({ name: 1 });

        // Get tasks only from selected projects
        const projectIds = projects.map(project => project._id);

        const tasks = await Task.find({
            projectId: { $in: projectIds }
        }).select("assignedTo status priority");

        // Calculate employee performance
        const performance = users.map(user => {
            const assignedTasks = tasks.filter(
                task => isTaskAssignedTo(task.assignedTo, user._id)
            );

            const totalTasks = assignedTasks.length;

            const completedTasks = assignedTasks.filter(
                task => task.status === "done"
            ).length;

            const inProgressTasks = assignedTasks.filter(
                task => task.status === "in_progress"
            ).length;

            const pendingTasks = assignedTasks.filter(
                task => task.status === "todo"
            ).length;

            const openTasks = pendingTasks + inProgressTasks;

            const highPriorityTasks = assignedTasks.filter(
                task => task.priority === "high"
            ).length;

            const completionPercentage = totalTasks === 0
                ? 0
                : Math.round(
                    (completedTasks / totalTasks) * 100
                );

            return {
                employee: {
                    id: user._id,
                    name: user.name,
                    email: user.email,
                    role: user.role
                },
                totalTasks,
                completedTasks,
                openTasks,
                pendingTasks,
                inProgressTasks,
                highPriorityTasks,
                completionPercentage
            };
        });

        return res.status(200).json({
            message: "Employee Performance Retrieved Successfully",
            filters: {
                projectId: projectId || null,
                employeeId: employeeId || null
            },
            count: performance.length,
            performance
        });

    } catch (error) {
        console.error("Employee Performance Error:", error.message);

        return res.status(500).json({
            message: "Something went wrong while retrieving employee performance"
        });
    }
};
