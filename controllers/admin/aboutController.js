// controllers/admin/aboutController.js
// Admin: hakkimda icerigi + CV (TR/EN) yonetimi

const Setting = require('../../models/Setting');
const sanitize = require('../../lib/sanitize');
const fs = require('fs');
const path = require('path');

// GET /admin/about — form
exports.form = async (req, res) => {
  const settings = await Setting.getAll();
  res.render('admin/about/form', {
    title: 'Hakkımda',
    settings,
    msg: req.query.msg || null
  });
};

// POST /admin/about — kaydet
// req.files: { cv_tr: [file], cv_en: [file] } — multer.fields'in verdigi yapi
exports.save = async (req, res) => {
  const settings = await Setting.getAll();

  // 1) About icerigi textarea'dan gelir — XSS savunmasi icin sanitize
  const cleanAbout = sanitize.richHtml(req.body.about_content || '');
  await Setting.set('about_content', cleanAbout);

  // 2) CV TR — yeni dosya varsa yukle, eskiyi sil
  await handleCvUpload(req.files?.cv_tr?.[0], settings.cv_tr_url, 'cv_tr_url');

  // 3) CV EN — ayni sekilde
  await handleCvUpload(req.files?.cv_en?.[0], settings.cv_en_url, 'cv_en_url');

  // 4) Profil fotosu — yeni upload varsa eski silinir, path 'profile_pic_url'e yazilir
  await handleProfileUpload(req.files?.profile_pic?.[0], settings.profile_pic_url);

  // Silme istegi geldiyse (checkbox)
  if (req.body.delete_cv_tr === '1') {
    await deleteCv(settings.cv_tr_url, 'cv_tr_url');
  }
  if (req.body.delete_cv_en === '1') {
    await deleteCv(settings.cv_en_url, 'cv_en_url');
  }
  if (req.body.delete_profile_pic === '1') {
    await deleteCv(settings.profile_pic_url, 'profile_pic_url');
  }

  // Locals'i yenile ki public /about anlik yenilenmis degerleri gorsun
  await Setting.loadIntoLocals(req.app);

  res.redirect('/admin/about?msg=saved');
};

// Yardimci: yeni CV yuklendiyse eskisini sil, yeni path'i settings'e yaz
async function handleCvUpload(file, oldPath, settingKey) {
  if (!file) return;
  const newPath = '/uploads/cv/' + file.filename;

  if (oldPath && oldPath.startsWith('/uploads/')) {
    const abs = path.join(__dirname, '..', '..', 'public', oldPath);
    fs.unlink(abs, () => {});
  }

  await Setting.set(settingKey, newPath);
}

// Yardimci: profil fotosu — ayni mantik, farkli klasor
async function handleProfileUpload(file, oldPath) {
  if (!file) return;
  const newPath = '/uploads/profile/' + file.filename;

  if (oldPath && oldPath.startsWith('/uploads/')) {
    const abs = path.join(__dirname, '..', '..', 'public', oldPath);
    fs.unlink(abs, () => {});
  }

  await Setting.set('profile_pic_url', newPath);
}

// Yardimci: CV'yi tamamen sil
async function deleteCv(oldPath, settingKey) {
  if (oldPath && oldPath.startsWith('/uploads/')) {
    const abs = path.join(__dirname, '..', '..', 'public', oldPath);
    fs.unlink(abs, () => {});
  }
  await Setting.set(settingKey, '');
}
