import mongoose from "mongoose";
import Task from "../models/Task.js";
import Project from "../models/Project.js";
import { logTaskActivity } from "./taskActivityController.js";
import Comment from "../models/Comment.js";
import TaskActivity from "../models/TaskActivity.js";
import User from "../models/User.js";
import {
    getTaskAssigneeIds,
    isTaskAssignedTo
} from "../utils/taskAssignees.js";
import { createNotifications } from "../utils/createNotifications.js";

const validateTaskAssignees = async (value, project) => {
    const assigneeIds = getTaskAssigneeIds(value);

    if (assigneeIds.some((userId) => !mongoose.isValidObjectId(userId))) {
        return {
            error: {
                status: 400,
                message: "Invalid Assigned User ID"
            }
        };
    }

    if (assigneeIds.length === 0) {
        return { assigneeIds };
    }

    const users = await User.find({
        _id: { $in: assigneeIds }
    }).select("_id");

    if (users.length !== assigneeIds.length) {
        return {
            error: {
                status: 404,
                message: "One or more assigned users were not found"
            }
        };
    }

    const projectAssigneeIds = new Set([
        project.projectManagerId.toString(),
        ...project.memberIds.map((memberId) => memberId.toString())
    ]);

    if (assigneeIds.some((userId) => !projectAssigneeIds.has(userId))) {
        return {
            error: {
                status: 400,
                message: "Assigned users must belong to this project"
            }
        };
    }

    return { assigneeIds };
};


// Get Tasks with Search, Filters and Sorting
export const getTasks = async (req, res) => {
    try {
        const {
            search,
            projectId,
            status,
            priority,
            assignedTo,
            sortBy = "createdAt",
            sortOrder = "desc"
        } = req.query;

        if (projectId && !mongoose.isValidObjectId(projectId)) {
            return res.status(400).json({
                message: "Invalid Project ID"
            });
        }

        // Validate Filters
        if (
            status &&
            !["todo", "in_progress", "done"].includes(status)
        ) {
            return res.status(400).json({
                message: "Invalid Task Status"
            });
        }

        if (
            priority &&
            !["low", "medium", "high"].includes(priority)
        ) {
            return res.status(400).json({
                message: "Invalid Task Priority"
            });
        }

        if (
            assignedTo &&
            !mongoose.isValidObjectId(assignedTo)
        ) {
            return res.status(400).json({
                message: "Invalid Assigned User ID"
            });
        }

        if (!["createdAt", "dueDate"].includes(sortBy)) {
            return res.status(400).json({
                message: "Invalid Sort Field"
            });
        }

        if (!["asc", "desc"].includes(sortOrder)) {
            return res.status(400).json({
                message: "Invalid Sort Order"
            });
        }

        // Prepare Base Task Filter
        let taskFilter = {};

        // Admin can access all projects
        if (req.user.role !== "admin") {
            const projects = await Project.find({
                $or: [
                    { projectManagerId: req.user.id },
                    { memberIds: req.user.id }
                ]
            }).select("_id");

            const projectIds = projects.map(
                project => project._id
            );

            if (
                projectId &&
                !projectIds.some(
                    accessibleProjectId =>
                        accessibleProjectId.toString() === projectId
                )
            ) {
                return res.status(403).json({
                    message: "You don't have permission to view tasks in this project"
                });
            }

            // Members and Project Managers can view
            // all tasks in their accessible projects
            taskFilter.projectId = {
                $in: projectIds
            };
        }

        if (projectId) {
            taskFilter.projectId = projectId;
        }

        // Search by Task Title
        if (search && search.trim()) {
            const escapedSearch = search.trim().replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            taskFilter.title = {
                $regex: escapedSearch,
                $options: "i"
            };
        }

        // Apply Status Filter
        if (status) {
            taskFilter.status = status;
        }

        // Apply Priority Filter
        if (priority) {
            taskFilter.priority = priority;
        }

        // Apply Assigned Employee Filter
        if (assignedTo) {
            taskFilter.assignedTo = assignedTo;
        }

        // Sorting
        const sortDirection = sortOrder === "asc" ? 1 : -1;

        const sortOptions = {
            [sortBy]: sortDirection
        };

        // Retrieve Filtered Tasks
        const tasks = await Task.find(taskFilter)
            .populate("projectId", "name projectManagerId")
            .populate("assignedTo", "name email")
            .populate("createdBy", "name email")
            .sort(sortOptions);

        return res.status(200).json({
            message: "Tasks Retrieved Successfully",
            count: tasks.length,
            filters: {
                search: search || null,
                projectId: projectId || null,
                status: status || null,
                priority: priority || null,
                assignedTo: assignedTo || null,
                sortBy,
                sortOrder
            },
            tasks
        });

    } catch (error) {
        console.error("Get Tasks Error:", error.message);

        return res.status(500).json({
            message: "Something went wrong while retrieving tasks"
        });
    }
};

// Get Task By ID
export const getTaskById = async (req, res) => {
    try {
        const { id } = req.params;

        // Validate Task ID
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid Task ID"
            });
        }

        // Find Task
        const task = await Task.findById(id)
            .populate({
                path: "projectId",
                select: "name description status projectManagerId memberIds",
                populate: [
                    {
                        path: "projectManagerId",
                        select: "name email role"
                    },
                    {
                        path: "memberIds",
                        select: "name email role"
                    }
                ]
            })
            .populate("assignedTo", "name email role")
            .populate("createdBy", "name email role");

        if (!task) {
            return res.status(404).json({
                message: "Task Not Found"
            });
        }

        // Find Related Project
        const project = await Project.findById(task.projectId._id);

        if (!project) {
            return res.status(404).json({
                message: "Related Project Not Found"
            });
        }

        // Check Access Permission
        const isAdmin = req.user.role === "admin";

        const isProjectManager =
            project.projectManagerId.toString() === req.user.id;

        const isProjectMember = project.memberIds.some(
            memberId => memberId.toString() === req.user.id
        );
        const isAssignedToTask = isTaskAssignedTo(task.assignedTo, req.user.id);

        if (!isAdmin && !isProjectManager && !isProjectMember && !isAssignedToTask) {
            return res.status(403).json({
                message: "You don't have permission to view this task"
            });
        }

        return res.status(200).json({
            message: "Task Retrieved Successfully",
            task
        });

    } catch (error) {
        console.error("Get Task By ID Error:", error.message);

        return res.status(500).json({
            message: "Something went wrong while retrieving task"
        });
    }
};

// Create New Task
export const createTask = async (req, res) => {
    try {
        const {
            projectId,
            title,
            description,
            assignedTo,
            priority,
            dueDate
        } = req.body;

        // Validate Project ID
        if (!mongoose.isValidObjectId(projectId)) {
            return res.status(400).json({
                message: "Valid Project ID is required"
            });
        }

        // Validate Task Title
        if (typeof title !== "string" || !title.trim()) {
            return res.status(400).json({
                message: "Task title is required"
            });
        }

        // Find Project
        const project = await Project.findById(projectId);

        if (!project) {
            return res.status(404).json({
                message: "Project Not Found"
            });
        }

        // Check Project Management Permission
        const isAdmin = req.user.role === "admin";

        const isProjectManager =
            project.projectManagerId.toString() === req.user.id;

        if (!isAdmin && !isProjectManager) {
            return res.status(403).json({
                message: "Only Admin or Project Manager can create tasks"
            });
        }

        if (project.status === "completed") {
            return res.status(409).json({
                message: "This project is completed. Reopen it before creating new tasks."
            });
        }

        const assignmentValidation = await validateTaskAssignees(
            assignedTo,
            project
        );

        if (assignmentValidation.error) {
            return res
                .status(assignmentValidation.error.status)
                .json({ message: assignmentValidation.error.message });
        }

        // Create Task with trusted server-side data
        const task = await Task.create({
            projectId: project._id,
            title: title.trim(),
            description:
                typeof description === "string"
                    ? description.trim()
                    : "",
            assignedTo: assignmentValidation.assigneeIds,
            createdBy: req.user.id,
            priority: priority || "medium",
            dueDate: dueDate || null
        });

        // Log Task Creation Activity
        await logTaskActivity({
            taskId: task._id,
            actorId: req.user.id,
            action: "Task Created",
            details: {
                title: task.title
            }
        });

        await createNotifications({
            recipientIds: assignmentValidation.assigneeIds,
            actorId: req.user.id,
            type: "task_assigned",
            title: "New task assigned",
            message: `You were assigned "${task.title}" in "${project.name}".`,
            project,
            task
        });

        return res.status(201).json({
            message: "Task Created Successfully",
            data: task
        });

    } catch (error) {
        console.error("Create Task Error:", error.message);

        if (
            error.name === "ValidationError" ||
            error.name === "CastError"
        ) {
            return res.status(400).json({
                message: "Invalid Task Data"
            });
        }

        return res.status(500).json({
            message: "Something went wrong while creating task"
        });
    }
};

// Update Task
export const updateTask = async (req, res) => {
    try {
        const { id } = req.params;

        // Validate Task ID
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid Task ID"
            });
        }

        // Find Task
        const task = await Task.findById(id);

        if (!task) {
            return res.status(404).json({
                message: "Task Not Found"
            });
        }

        // Find Related Project
        const project = await Project.findById(task.projectId);

        if (!project) {
            return res.status(404).json({
                message: "Related Project Not Found"
            });
        }

        // Store Previous Task Values
        const previousValues = {
            title: task.title,
            description: task.description,
            status: task.status,
            priority: task.priority,
            dueDate: task.dueDate
                ? new Date(task.dueDate).toISOString()
                : null,
            assignedTo: getTaskAssigneeIds(task.assignedTo).sort()
        };

        const isAdmin = req.user.role === "admin";

        const isProjectManager =
            project.projectManagerId.toString() === req.user.id;

        const isAssignedMember =
            isTaskAssignedTo(task.assignedTo, req.user.id) &&
            project.memberIds.some(
                (memberId) => memberId.toString() === req.user.id
            );

        // Admin and Project Manager can update all task fields
        if (isAdmin || isProjectManager) {

            const {
                title,
                description,
                assignedTo,
                priority,
                status,
                dueDate
            } = req.body;

            if (title !== undefined) {
                if (typeof title !== "string" || !title.trim()) {
                    return res.status(400).json({
                        message: "Task title cannot be empty"
                    });
                }

                task.title = title.trim();
            }

            if (description !== undefined) {
                if (typeof description !== "string") {
                    return res.status(400).json({
                        message: "Invalid Task Description"
                    });
                }

                task.description = description.trim();
            }

            if (priority !== undefined) {
                if (!["low", "medium", "high"].includes(priority)) {
                    return res.status(400).json({
                        message: "Invalid Task Priority"
                    });
                }

                task.priority = priority;
            }

            if (status !== undefined) {
                if (!["todo", "in_progress", "done"].includes(status)) {
                    return res.status(400).json({
                        message: "Invalid Task Status"
                    });
                }

                if (
                    project.status === "completed" &&
                    status !== task.status &&
                    status !== "done"
                ) {
                    return res.status(409).json({
                        message: "Reopen the project before moving a completed-project task back to an open status."
                    });
                }

                task.status = status;
            }

            if (assignedTo !== undefined) {
                const assignmentValidation = await validateTaskAssignees(
                    assignedTo,
                    project
                );

                if (assignmentValidation.error) {
                    return res
                        .status(assignmentValidation.error.status)
                        .json({
                            message: assignmentValidation.error.message
                        });
                }

                task.assignedTo = assignmentValidation.assigneeIds;
            }

            if (dueDate !== undefined) {
                if (dueDate === null || dueDate === "") {
                    task.dueDate = null;
                } else {
                    const parsedDate = new Date(dueDate);

                    if (Number.isNaN(parsedDate.getTime())) {
                        return res.status(400).json({
                            message: "Invalid Due Date"
                        });
                    }

                    task.dueDate = parsedDate;
                }
            }

        } else if (isAssignedMember) {

            // Member can update only task status
            const allowedFields = ["status"];

            const requestedFields = Object.keys(req.body);

            const hasRestrictedFields = requestedFields.some(
                (field) => !allowedFields.includes(field)
            );

            if (
                hasRestrictedFields ||
                requestedFields.length !== 1 ||
                !["todo", "in_progress", "done"].includes(req.body.status)
            ) {
                return res.status(403).json({
                    message: "Members can only update their assigned task status"
                });
            }

            task.status = req.body.status;

        } else {
            return res.status(403).json({
                message: "You don't have permission to update this task"
            });
        }

        await task.save();

        // Track Changed Values
        const changes = {};

        if (previousValues.title !== task.title) {
            changes.title = {
                from: previousValues.title,
                to: task.title
            };
        }

        if (previousValues.description !== task.description) {
            changes.description = {
                from: previousValues.description,
                to: task.description
            };
        }

        if (previousValues.status !== task.status) {
            changes.status = {
                from: previousValues.status,
                to: task.status
            };
        }

        if (previousValues.priority !== task.priority) {
            changes.priority = {
                from: previousValues.priority,
                to: task.priority
            };
        }

        const currentDueDate = task.dueDate
    ? new Date(task.dueDate).toISOString()
    : null;

    if (previousValues.dueDate !== currentDueDate) {
        changes.dueDate = {
            from: previousValues.dueDate,
            to: currentDueDate
        };
    }

        const currentAssignedTo = getTaskAssigneeIds(task.assignedTo).sort();
        const newlyAssignedIds = currentAssignedTo.filter(
            (assigneeId) => !previousValues.assignedTo.includes(assigneeId)
        );

        if (
            JSON.stringify(previousValues.assignedTo) !==
            JSON.stringify(currentAssignedTo)
        ) {
            changes.assignedTo = {
                from: previousValues.assignedTo,
                to: currentAssignedTo
            };
        }

        // Create Activity Log
        if (Object.keys(changes).length > 0) {
            await logTaskActivity({
                taskId: task._id,
                actorId: req.user.id,
                action: "Task Updated",
                details: { changes }
            });
        }

        if (newlyAssignedIds.length > 0) {
            await createNotifications({
                recipientIds: newlyAssignedIds,
                actorId: req.user.id,
                type: "task_assigned",
                title: "New task assigned",
                message: `You were assigned "${task.title}" in "${project.name}".`,
                project,
                task
            });
        }

        if (changes.status) {
            const statusLabels = {
                todo: "To do",
                in_progress: "In progress",
                done: "Completed"
            };
            const statusRecipients = [
                ...currentAssignedTo,
                task.createdBy,
                project.projectManagerId
            ].filter(
                (recipientId) =>
                    String(recipientId) !== req.user.id &&
                    !newlyAssignedIds.includes(String(recipientId))
            );

            await createNotifications({
                recipientIds: statusRecipients,
                actorId: req.user.id,
                type: "task_status_changed",
                title: task.status === "done"
                    ? "Task completed"
                    : "Task status updated",
                message: `"${task.title}" moved from ${statusLabels[previousValues.status]} to ${statusLabels[task.status]} in "${project.name}".`,
                toastEligible: task.status === "done",
                project,
                task
            });
        }

        return res.status(200).json({
            message: "Task Updated Successfully",
            data: task
        });

    } catch (error) {
        console.error("Update Task Error:", error.message);

        if (
            error.name === "ValidationError" ||
            error.name === "CastError"
        ) {
            return res.status(400).json({
                message: "Invalid Task Data"
            });
        }

        return res.status(500).json({
            message: "Something went wrong while updating task"
        });
    }
};

// Delete Task with Related Data
export const deleteTask = async (req, res) => {
    try {
        const { id } = req.params;

        // Validate Task ID
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid Task ID"
            });
        }

        // Find Task
        const task = await Task.findById(id);

        if (!task) {
            return res.status(404).json({
                message: "Task Not Found"
            });
        }

        // Find Related Project
        const project = await Project.findById(task.projectId);

        if (!project) {
            return res.status(404).json({
                message: "Related Project Not Found"
            });
        }

        // Check Permissions
        const isAdmin = req.user.role === "admin";

        const isProjectManager =
            project.projectManagerId.toString() === req.user.id;

        if (!isAdmin && !isProjectManager) {
            return res.status(403).json({
                message: "You don't have permission to delete this task"
            });
        }

        // Delete Related Comments
        await Comment.deleteMany({
            taskId: id
        });

        // Delete Related Activities
        await TaskActivity.deleteMany({
            taskId: id
        });

        // Delete Task
        await Task.findByIdAndDelete(id);

        return res.status(200).json({
            message: "Task and related data deleted successfully"
        });

    } catch (error) {
        console.error("Delete Task Error:", error.message);

        return res.status(500).json({
            message: "Something went wrong while deleting task"
        });
    }
};
