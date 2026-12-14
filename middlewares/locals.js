// middlewares/locals.js
// Her istekte template'lere geçmek istedigimiz "session'a duyarli" degiskenleri
// res.locals'a yazariz. Boylece <% if (isAdmin) { %> gibi kullanabiliriz.

exports.setLocals = (req, res, next) => {
  res.locals.isAdmin = !!(req.session && req.session.userId);
  res.locals.maintenanceActive = req.app.locals.maintenanceMode === '1';
  res.locals.currentPath = req.path;   // ileride navbar highlight icin de kullaniriz
  next();
};
