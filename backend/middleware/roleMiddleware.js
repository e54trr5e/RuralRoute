const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    console.log("AUTH DEBUG - User ID:", req.user?._id);
    console.log("AUTH DEBUG - User Role:", req.user?.role);
    console.log("AUTH DEBUG - Allowed Roles:", allowedRoles);

    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to perform this action.",
      });
    }

    next();
  };
};

export default authorize;