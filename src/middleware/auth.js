// Session based access control.

// Usage: router.use(requireRole('admin'))
function requireRole(role) {
  return (req, res, next) => {
    if (req.session.user && req.session.user.role === role) return next();
    if (req.session.user) {
      return res.status(403).render('error', { title: 'Access denied', message: 'You do not have permission to view this page.' });
    }
    req.session.flash = { type: 'danger', message: 'Please log in to continue.' };
    res.redirect('/login');
  };
}

// Sends logged-in users to their own dashboard (used on login/register pages).
function redirectIfLoggedIn(req, res, next) {
  if (req.session.user) return res.redirect('/' + req.session.user.role);
  next();
}

module.exports = { requireRole, redirectIfLoggedIn };
