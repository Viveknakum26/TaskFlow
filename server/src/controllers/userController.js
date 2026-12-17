
import User from "../models/User.js";
import Project from "../models/Project.js";

// Get All Users (Admin Only)
export const getUsers = async (req, res) => {
    try {
        const users = await User.find()
            .select("name email role createdAt")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            message: "Users Retrieved Successfully",
            count: users.length,
            users
        });

    } catch (error) {
        console.error("Get Users Error:", error.message);

        return res.status(500).json({
            message: "Something went wrong while retrieving users"
        });
    }
};

// Get Teams From Projects Accessible To Logged-in User
export const getMyProjectTeams = async (req, res) => {
    try {
        const projects = await Project.find({
            $or: [
                { projectManagerId: req.user.id },
                { memberIds: req.user.id }
            ]
        })
            .select("name projectManagerId memberIds")
            .populate("projectManagerId", "name email role")
            .populate("memberIds", "name email role")
            .sort({ name: 1 });

        const teams = projects.map((project) => {
            const membersMap = new Map();

            if (project.projectManagerId) {
                membersMap.set(
                    project.projectManagerId._id.toString(),
                    project.projectManagerId
                );
            }

            project.memberIds.forEach((member) => {
                if (member) {
                    membersMap.set(member._id.toString(), member);
                }
            });

            const members = [...membersMap.values()].map((member) => ({
                id: member._id,
                name: member.name,
                email: member.email,
                role: member.role,
                isProjectManager:
                    member._id.toString() ===
                    project.projectManagerId?._id.toString()
            }));

            return {
                projectId: project._id,
                projectName: project.name,
                members
            };
        });

        return res.status(200).json({
            message: "Project Teams Retrieved Successfully",
            count: teams.length,
            teams
        });

    } catch (error) {
        console.error("Get My Project Teams Error:", error.message);

        return res.status(500).json({
            message: "Something went wrong while retrieving project teams"
        });
    }
};

// Get Logged-in User Profile
export const getMyProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user.id)
            .select("name email role createdAt updatedAt");

        if (!user) {
            return res.status(404).json({
                message: "User Not Found"
            });
        }

        return res.status(200).json({
            message: "Profile Retrieved Successfully",
            user
        });

    } catch (error) {
        console.error("Get My Profile Error:", error.message);

        return res.status(500).json({
            message: "Something went wrong while retrieving profile"
        });
    }
};

// Update Logged-in User Profile
export const updateMyProfile = async (req, res) => {
    try {
        const { name, email } = req.body;

        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                message: "User Not Found"
            });
        }

        if (name !== undefined) {
            if (typeof name !== "string" || !name.trim()) {
                return res.status(400).json({
                    message: "Name cannot be empty"
                });
            }

            user.name = name.trim();
        }

        if (email !== undefined) {
            if (
                typeof email !== "string" ||
                !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
            ) {
                return res.status(400).json({
                    message: "Invalid Email Address"
                });
            }

            const normalizedEmail = email.trim().toLowerCase();

            const existingUser = await User.findOne({
                email: normalizedEmail,
                _id: { $ne: req.user.id }
            });

            if (existingUser) {
                return res.status(409).json({
                    message: "Email is already in use"
                });
            }

            user.email = normalizedEmail;
        }

        await user.save();

        return res.status(200).json({
            message: "Profile Updated Successfully",
            user: {
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Update My Profile Error:", error.message);

        return res.status(500).json({
            message: "Something went wrong while updating profile"
        });
    }
};
