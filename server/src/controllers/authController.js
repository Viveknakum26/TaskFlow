import User from "../models/User.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import sendPasswordResetEmail from "../services/emailService.js";


// Register User
export const registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        // Check Required Fields
        if (!name || !email || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        // Check Existing Email
        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(400).json({
                message: "Email already registered"
            });
        }

        // Hash Password
        const passwordHash = await bcrypt.hash(password, 10);

        // Create New User
        const user = await User.create({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            passwordHash
        });

        // Send Response
        res.status(201).json({
            message: "User Registered Successfully",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// Login User
export const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Check Required Fields
        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: "Email and Password are required"
            });
        }

        // Find User and Get Password Hash
        const user = await User.findOne({
            email: email.trim().toLowerCase()
        }).select("+passwordHash");

        if (!user) {
            return res.status(401).json({
                message: "Invalid Email or Password"
            });
        }

        if (!user.passwordHash) {
            return res.status(500).json({
                message: "Password hash is missing"
            });
        }

        // Compare Password
        const isMatch = await bcrypt.compare(
            password,
            user.passwordHash
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid Email or Password"
            });
        }

        // Check JWT Secret
        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is not configured");
        }

        // Generate JWT Token
        const token = jwt.sign(
            {
                id: user._id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1d"
            }
        );

        // Send Response
        return res.status(200).json({
            message: "Login Successful",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Login Error:", error.message);

        return res.status(500).json({
            message: "Something went wrong during login"
        });
    }
};

 // Forgot Password
export const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        // Validate Email
        if (typeof email !== "string" || !email.trim()) {
            return res.status(400).json({
                message: "Email is required"
            });
        }

        // Find User
        const user = await User.findOne({
            email: email.trim().toLowerCase()
        });

        // Same response whether account exists or not
        const successMessage = {
            message: "If an account exists with this email, a password reset link will be sent."
        };

        if (!user) {
            return res.status(200).json(successMessage);
        }

        // Generate Secure Reset Token
        const resetToken = crypto.randomBytes(32).toString("hex");

        // Hash Token Before Saving
        const hashedToken = crypto
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");

        // Save Token and Expiry
        user.resetPasswordToken = hashedToken;
        user.resetPasswordExpires = Date.now() + 15 * 60 * 1000;

        await user.save();

        // Email integration will be added in the next step.
        // Never return the reset token in the API response.
        
        // Create Password Reset URL
        const resetURL = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;

        // Send Reset Email
        try {
            await sendPasswordResetEmail(user.email, resetURL);
        } catch (emailError) {

            // Remove Token if Email Sending Fails
            user.resetPasswordToken = null;
            user.resetPasswordExpires = null;

            await user.save();

            throw emailError;
        }

        return res.status(200).json(successMessage);

    } catch (error) {
        console.error("Forgot Password Error:", error.message);

        return res.status(500).json({
            message: "Something went wrong. Please try again later."
        });
    }
};

// Reset Password
export const resetPassword = async (req, res) => {
    try {
        const { token } = req.params;

        if (typeof token !== "string" || !token.trim()) {
            return res.status(400).json({
                message: "Invalid password reset link"
            });
        }
        
        const { password, confirmPassword } = req.body;

        // Validate Password Fields
        if (
            typeof password !== "string" ||
            typeof confirmPassword !== "string" ||
            !password ||
            !confirmPassword
        ) {
            return res.status(400).json({
                message: "Both password fields are required"
            });
        }

        // Check Password Length
        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must be at least 8 characters"
            });
        }

        // Check Password Confirmation
        if (password !== confirmPassword) {
            return res.status(400).json({
                message: "Passwords do not match"
            });
        }

        // Hash Received Token
        const hashedToken = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        // Find User With Valid Reset Token
        const user = await User.findOne({
            resetPasswordToken: hashedToken,
            resetPasswordExpires: { $gt: Date.now() }
        }).select("+resetPasswordToken +resetPasswordExpires");

        if (!user) {
            return res.status(400).json({
                message: "Reset link is invalid or expired"
            });
        }

        // Hash New Password
        user.passwordHash = await bcrypt.hash(password, 10);

        // Clear Reset Token
        user.resetPasswordToken = null;
        user.resetPasswordExpires = null;

        await user.save();

        return res.status(200).json({
            message: "Password Reset Successful. Please Login Again."
        });

    } catch (error) {
        console.error("Reset Password Error:", error.message);

        return res.status(500).json({
            message: "Something went wrong while resetting password"
        });
    }
};

// Get Current Logged-in User
export const getCurrentUser = async (req, res) => {
    try {
        return res.status(200).json({
            message: "User Profile Fetched Successfully",
            user: req.user
        });

    } catch (error) {
        console.error("Get Current User Error:", error.message);

        return res.status(500).json({
            message: "Something went wrong while fetching user profile"
        });
    }
};
