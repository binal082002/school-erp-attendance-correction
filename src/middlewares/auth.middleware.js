function requireAuth(req, res, next) {
  if (!req.session.user) {
    return res.redirect("/login");
  }

  next();
}

function requireRole(role) {
  return (req, res, next) => {
    if (!req.session.user) {
      return res.redirect("/login");
    }

    if (req.session.user.role !== role) {
      return res.status(403).render("error", {
        message: "You do not have permission to access this page.",
      });
    }

    next();
  };
}

module.exports = {
  requireAuth,
  requireRole,
};
