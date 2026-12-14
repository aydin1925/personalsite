// middlewares/maintenance.js
// Bakim modu — settings.maintenance_mode = '1' iken
// admin disindaki ziyaretcilere bakim sayfasi gosterir

exports.checkMaintenance = (req, res, next) => {
  // Bakim modu kapaliysa hicbir sey yapma
  if (req.app.locals.maintenanceMode !== '1') {
    return next();
  }

  // Admin panele erisim her zaman acik olmali (site tekrar acilabilsin)
  if (req.path.startsWith('/admin')) {
    return next();
  }

  // Admin giris yapmissa siteyi normal gorsun (preview modu)
  if (req.session && req.session.userId) {
    return next();
  }

  // Kalan herkes bakim sayfasi
  res.status(503).render('pages/maintenance', {
    title: 'Bakim'
  });
};
