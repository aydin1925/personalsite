// controllers/admin/settingsController.js
// Admin: site ayarlari yonetimi

const Setting = require('../../models/Setting');

// GET /admin/settings — ayar formu
exports.form = async (req, res) => {
  const settings = await Setting.getAll();
  res.render('admin/settings/form', {
    title: 'Site Ayarlari',
    settings,
    msg: req.query.msg || null
  });
};

// POST /admin/settings — kaydet
exports.save = async (req, res) => {
  // Checkbox'lar: isaretli degilse req.body'de hic gelmez
  // maintenance_mode gibi bool ayarlari icin default 0 vermeliyiz
  const booleanKeys = ['maintenance_mode'];
  for (const key of booleanKeys) {
    if (!(key in req.body)) req.body[key] = '0';
    if (req.body[key] === 'on' || req.body[key] === '1') req.body[key] = '1';
    else req.body[key] = '0';
  }

  // Tum ayarlari upsert et
  await Setting.setMany(req.body);

  // app.locals'i yenile — template'ler taze ayarlari alsin
  await Setting.loadIntoLocals(req.app);

  res.redirect('/admin/settings?msg=saved');
};
