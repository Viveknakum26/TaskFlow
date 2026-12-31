import mongoose from "mongoose";
import Project from "../models/Project.js";
import Task from "../models/Task.js";
import Comment from "../models/Comment.js";
import TaskActivity from "../models/TaskActivity.js";
import User from "../models/User.js";
import { getTaskAssigneeIds } from "../utils/taskAssignees.js";
import { createNotifications } from "../utils/createNotifications.js";

// Create New Project
export const createProject = async (req, res) => {
    try {
        const { name, description } = req.body;

        // Validate Project Name
        if (typeof name !== "string" || !name.trim()) {
            return res.status(400).json({
                message: "Project name is required"
            });
        }

        // Create Project
        const project = await Project.create({
            name: name.trim(),
            description:
                typeof description === "string"
                    ? description.trim()
                    : "",
            projectManagerId: req.user.id
        });

        return res.status(201).json({
            message: "Project Created Successfully",
            project
        });

    } catch (error) {
        console.error("Create Project Error:", error.message);

        return res.status(500).json({
            message: "Something went wrong while creating project"
        });
    }
};

// Get Projects
export const getProjects = async (req, res) => {
    try {
        let projects;

        // Admin can access all projects
        if (req.user.role === "admin") {
            projects = await Project.find()
                .populate("projectManagerId", "name email")
                .populate("memberIds", "name email")
                .sort({ createdAt: -1 });
        } else {
            // Project Manager and Member can access
            // their own or assigned projects
            projects = await Project.find({
                $or: [
                    { projectManagerId: req.user.id },
                    { memberIds: req.user.id }
                ]
            })
                .populate("projectManagerId", "name email")
                .populate("memberIds", "name email")
                .sort({ createdAt: -1 });
        }

        return res.status(200).json({
            message: "Projects Retrieved Successfully",
            count: projects.length,
            projects
        });

    } catch (error) {
        console.error("Get Projects Error:", error.message);

        return res.status(500).json({
            message: "Something went wrong while retrieving projects"
        });
    }
};

// Get Project By ID
export const getProjectById = async (req, res) => {
    try {
        const { id } = req.params;

        // Validate Project ID
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid Project ID"
            });
        }

        // Find Project
        const project = await Project.findById(id)
            .populate("projectManagerId", "name email role")
            .populate("memberIds", "name email role");

        // Check Project Exists
        if (!project) {
            return res.status(404).json({
                message: "Project Not Found"
            });
        }

        // Check Access Permission
        const isAdmin = req.user.role === "admin";

        const isProjectManager =
            project.projectManagerId._id.toString() === req.user.id;

        const isProjectMember = project.memberIds.some(
            member => member._id.toString() === req.user.id
        );

        if (!isAdmin && !isProjectManager && !isProjectMember) {
            return res.status(403).json({
                message: "You don't have permission to view this project"
            });
        }

        return res.status(200).json({
            message: "Project Retrieved Successfully",
            project
        });

    } catch (error) {
        console.error("Get Project By ID Error:", error.message);

        return res.status(500).json({
            message: "Something went wrong while retrieving project"
        });
    }
};

// Update Project
export const updateProject = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, description, status } = req.body;

        // Validate Project ID
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid Project ID"
            });
        }

        // Find Project
        const project = await Project.findById(id);

        if (!project) {
            return res.status(404).json({
                message: "Project Not Found"
            });
        }

        const previousStatus = project.status;

        // Check Permission
        const isAdmin = req.user.role === "admin";

        const isProjectManager =
            project.projectManagerId.toString() === req.user.id;

        if (!isAdmin && !isProjectManager) {
            return res.status(403).json({
                message: "You don't have permission to update this project"
            });
        }

        // Validate and Update Name
        if (name !== undefined) {
            if (typeof name !== "string" || !name.trim()) {
                return res.status(400).json({
                    message: "Project name cannot be empty"
                });
            }

            project.name = name.trim();
        }

        // Update Description
        if (description !== undefined) {
            if (typeof description !== "string") {
                return res.status(400).json({
                    message: "Invalid Project Description"
                });
            }

            project.description = description.trim();
        }

        // Update Status
        if (status !== undefined) {
            if (!["active", "completed"].includes(status)) {
                return res.status(400).json({
                    message: "Invalid Project Status"
                });
            }

            if (status === "completed" && project.status !== "completed") {
                const openTaskCount = await Task.countDocuments({
                    projectId: project._id,
                    status: { $ne: "done" }
                });

                if (openTaskCount > 0) {
                    return res.status(409).json({
                        message: `This project still has ${openTaskCount} open task${openTaskCount === 1 ? "" : "s"}. Complete them before completing the project.`,
                        openTaskCount
                    });
                }
            }

            project.status = status;
        }

        await project.save();

        if (previousStatus !== project.status) {
            await createNotifications({
                recipientIds: project.memberIds,
                actorId: req.user.id,
                type: "project_status_changed",
                title: project.status === "completed"
                    ? "Project completed"
                    : "Project reopened",
                message: `${project.name} is now marked ${project.status}.`,
                toastEligible: project.status === "completed",
                project
            });
        }

        return res.status(200).json({
            message: "Project Updated Successfully",
            project
        });

    } catch (error) {
        console.error("Update Project Error:", error.message);

        return res.status(500).json({
            message: "Something went wrong while updating project"
        });
    }
};

// Delete Project
export const deleteProject = async (req, res) => {
    try {
        const { id } = req.params;

        // Validate Project ID
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid Project ID"
            });
        }

        // Find Project
        const project = await Project.findById(id);

        if (!project) {
            return res.status(404).json({
                message: "Project Not Found"
            });
        }

        // Check Permission
        const isAdmin = req.user.role === "admin";

        const isProjectManager =
            project.projectManagerId.toString() === req.user.id;

        if (!isAdmin && !isProjectManager) {
            return res.status(403).json({
                message: "You don't have permission to delete this project"
            });
        }

        // Step 1: Find all tasks of this project
        const tasks = await Task.find({
            projectId: id
        }).select("_id");

        // Step 2: Extract Task IDs
        const taskIds = tasks.map(task => task._id);

        // Step 3: Delete related comments
        await Comment.deleteMany({
            taskId: { $in: taskIds }
        });

        // Step 4: Delete related activities
        await TaskActivity.deleteMany({
            taskId: { $in: taskIds }
        });

        // Step 5: Delete all project tasks
        await Task.deleteMany({
            projectId: id
        });

        // Step 6: Delete project
        await Project.findByIdAndDelete(id);

        return res.status(200).json({
            message: "Project and all related data deleted successfully"
        });

    } catch (error) {
        console.error("Delete Project Error:", error.message);

        return res.status(500).json({
            message: "Something went wrong while deleting project"
        });
    }
};

// Add Project Member
export const addProjectMember = async (req, res) => {
    try {
        const { id } = req.params;
        const { userId } = req.body;

        // Validate Project ID
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid Project ID"
            });
        }

        // Validate User ID
        if (!mongoose.isValidObjectId(userId)) {
            return res.status(400).json({
                message: "Invalid User ID"
            });
        }

        // Find Project
        const project = await Project.findById(id);

        if (!project) {
            return res.status(404).json({
                message: "Project Not Found"
            });
        }

        // Check Permission
        const isAdmin = req.user.role === "admin";
        const isProjectManager =
            project.projectManagerId.toString() === req.user.id;

        if (!isAdmin && !isProjectManager) {
            return res.status(403).json({
                message: "You don't have permission to manage project members"
            });
        }

        // Find User
        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({
                message: "User Not Found"
            });
        }

        // Prevent adding Project Manager as a member
        if (project.projectManagerId.toString() === userId) {
            return res.status(400).json({
                message: "Project Manager cannot be added as a member"
            });
        }

        // Check Existing Member
        if (project.memberIds.some(memberId => memberId.toString() === userId)) {
            return res.status(409).json({
                message: "User is already a project member"
            });
        }

        // Add Member
        project.memberIds.push(userId);
        await project.save();

        await createNotifications({
            recipientIds: [userId],
            actorId: req.user.id,
            type: "project_added",
            title: "Added to a project",
            message: `You were added to the ${project.name} project.`,
            project
        });

        return res.status(200).json({
            message: "Project Member Added Successfully",
            project
        });

    } catch (error) {
        console.error("Add Project Member Error:", error.message);

        return res.status(500).json({
            message: "Something went wrong while adding project member"
        });
    }
};

// Remove Project Member
export const removeProjectMember = async (req, res) => {
    try {
        const { id, userId } = req.params;

        // Validate IDs
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Invalid Project ID"
            });
        }

        if (!mongoose.isValidObjectId(userId)) {
            return res.status(400).json({
                message: "Invalid User ID"
            });
        }

        // Find Project
        const project = await Project.findById(id);

        if (!project) {
            return res.status(404).json({
                message: "Project Not Found"
            });
        }

        // Check Permission
        const isAdmin = req.user.role === "admin";

        const isProjectManager =
            project.projectManagerId.toString() === req.user.id;

        if (!isAdmin && !isProjectManager) {
            return res.status(403).json({
                message: "You don't have permission to manage project members"
            });
        }

        // Check Member Exists
        const memberIndex = project.memberIds.findIndex(
            memberId => memberId.toString() === userId
        );

        if (memberIndex === -1) {
            return res.status(404).json({
                message: "User is not a member of this project"
            });
        }

        // Find Tasks Assigned to This Member in This Project
        const assignedTasks = await Task.find({
            projectId: id,
            assignedTo: userId
        }).select("_id assignedTo");

        const assignmentChanges = [];

        for (const task of assignedTasks) {
            const previousAssignees = getTaskAssigneeIds(task.assignedTo);
            const remainingAssignees = previousAssignees.filter(
                assigneeId => assigneeId !== String(userId)
            );

            if (remainingAssignees.length === previousAssignees.length) {
                continue;
            }

            task.assignedTo = remainingAssignees;
            await task.save();
            assignmentChanges.push({
                taskId: task._id,
                hasRemainingAssignees: remainingAssignees.length > 0
            });
        }

        if (assignmentChanges.length > 0) {
            await TaskActivity.insertMany(
                assignmentChanges.map(({ taskId, hasRemainingAssignees }) => ({
                    taskId,
                    actorId: req.user.id,
                    action: "Member Removed",
                    details: {
                        removedUserId: userId,
                        message: hasRemainingAssignees
                            ? "Member was removed from the task. Other assignees remain."
                            : "Member was removed from the task; no assignees remain."
                    }
                }))
            );
        }

        // Remove Member from Project
        project.memberIds.splice(memberIndex, 1);

        await project.save();

        return res.status(200).json({
            message: "Project Member Removed Successfully",
            unassignedTasks: assignmentChanges.filter(
                change => !change.hasRemainingAssignees
            ).length,
            updatedTasks: assignmentChanges.length,
            project
        });

    } catch (error) {
        console.error("Remove Project Member Error:", error.message);

        return res.status(500).json({
            message: "Something went wrong while removing project member"
        });
    }
};

// Get Available Project Members
export const getAvailableProjectMembers = async (req, res) => {
    try {
        const { id } = req.params;

        const project = await Project.findById(id)
            .select("projectManagerId memberIds");

        if (!project) {
            return res.status(404).json({
                message: "Project Not Found"
            });
        }

        const isAdmin = req.user.role === "admin";

        const isProjectManager =
            project.projectManagerId.toString() === req.user.id;

        if (!isAdmin && !isProjectManager) {
            return res.status(403).json({
                message: "You are not allowed to manage project members"
            });
        }

        const excludedUserIds = [
            project.projectManagerId,
            ...project.memberIds
        ];

        const users = await User.find({
            _id: { $nin: excludedUserIds }
        })
            .select("name email role createdAt")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            message: "Available Project Members Retrieved Successfully",
            count: users.length,
            users
        });

    } catch (error) {
        console.error("Get Available Project Members Error:", error);

        return res.status(500).json({
            message: "Server Error",
            error: error.message
        });
    }
};
