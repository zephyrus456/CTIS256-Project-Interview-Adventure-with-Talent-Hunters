// Makes the logged-in user and a one-time "flash" message available to every view.
module.exports = (req, res, next) => {
  res.locals.currentUser = req.session.user || null;
  res.locals.flash = req.session.flash || null;
  delete req.session.flash;
  // Defaults so views can always use these names
  res.locals.errors = {};
  res.locals.values = {};
  next();
};
