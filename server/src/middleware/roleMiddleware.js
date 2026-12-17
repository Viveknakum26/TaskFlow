
const roleMiddleware = (...allowedRoles) => {
    return (req, res, next) => {

        // User must be authenticated first
        if (!req.user) {
            return res.status(401).json({
                message: "Authentication Required"
            });
        }

        // Check user's role
        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                message: "Access Forbidden. You don't have permission."
            });
        }

        next();
    };
};

export default roleMiddleware;