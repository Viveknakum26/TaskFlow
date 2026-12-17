
import nodemailer from "nodemailer";

// Create Email Transporter
const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,

    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// Send Password Reset Email
const sendPasswordResetEmail = async (email, resetURL) => {
    await transporter.sendMail({
        from: `"TaskFlow" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: "TaskFlow - Password Reset Request",

        html: `
            <h2>Password Reset Request</h2>

            <p>We received a request to reset your TaskFlow password.</p>

            <p>Click the button below to reset your password:</p>

            <a href="${resetURL}"
               style="
                   display: inline-block;
                   padding: 12px 20px;
                   background-color: #2563eb;
                   color: white;
                   text-decoration: none;
                   border-radius: 6px;
               ">
                Reset Password
            </a>

            <p>This link will expire in 15 minutes.</p>

            <p>If you did not request this, please ignore this email.</p>
        `
    });
};

export default sendPasswordResetEmail;
