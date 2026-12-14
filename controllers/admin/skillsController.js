// controllers/admin/skillsController.js
// Admin: yetenekler CRUD (icon PNG upload)

const Skill = require('../../models/Skill');
const fs = require('fs');
const path = require('path');

exports.list = async (req, res) => {
  const skills = await Skill.getAll();
  res.render('admin/skills/list', {
    title: 'Yetenekler',
    skills,
    msg: req.query.msg || null
  });
};

exports.newForm = (req, res) => {
  res.render('admin/skills/form', {
    title: 'Yeni Yetenek',
    skill: {},
    action: '/admin/skills',
    submitLabel: 'Kaydet',
    error: null
  });
};

exports.create = async (req, res) => {
  try {
    if (req.file) req.body.icon = '/uploads/skills/' + req.file.filename;
    await Skill.create(req.body);
    res.redirect('/admin/skills?msg=created');
  } catch (err) {
    res.render('admin/skills/form', {
      title: 'Yeni Yetenek',
      skill: req.body,
      action: '/admin/skills',
      submitLabel: 'Kaydet',
      error: 'Hata: ' + err.message
    });
  }
};

exports.editForm = async (req, res) => {
  const skill = await Skill.findById(req.params.id);
  if (!skill) return res.status(404).send('Yetenek bulunamadi');

  res.render('admin/skills/form', {
    title: 'Yeteneği Düzenle',
    skill,
    action: `/admin/skills/${skill.id}`,
    submitLabel: 'Güncelle',
    error: null
  });
};

exports.update = async (req, res) => {
  try {
    const existing = await Skill.findById(req.params.id);
    if (!existing) return res.status(404).send('Yetenek bulunamadi');

    // Yeni dosya varsa: icon path'ini guncelle + eski dosyayi sil
    if (req.file) {
      req.body.icon = '/uploads/skills/' + req.file.filename;
      if (existing.icon && existing.icon.startsWith('/uploads/')) {
        const oldPath = path.join(__dirname, '..', '..', 'public', existing.icon);
        fs.unlink(oldPath, () => {});
      }
    } else {
      req.body.icon = existing.icon;
    }

    await Skill.update(req.params.id, req.body);
    res.redirect('/admin/skills?msg=updated');
  } catch (err) {
    res.render('admin/skills/form', {
      title: 'Yeteneği Düzenle',
      skill: { id: req.params.id, ...req.body },
      action: `/admin/skills/${req.params.id}`,
      submitLabel: 'Güncelle',
      error: 'Hata: ' + err.message
    });
  }
};

exports.remove = async (req, res) => {
  const existing = await Skill.findById(req.params.id);
  if (existing && existing.icon && existing.icon.startsWith('/uploads/')) {
    const oldPath = path.join(__dirname, '..', '..', 'public', existing.icon);
    fs.unlink(oldPath, () => {});
  }
  await Skill.delete(req.params.id);
  res.redirect('/admin/skills?msg=deleted');
};
