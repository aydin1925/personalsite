// controllers/admin/projectsController.js
// Admin: proje CRUD (multer ile gorsel yukleme)

const Project = require('../../models/Project');
const Skill = require('../../models/Skill');
const sanitize = require('../../lib/sanitize');
const fs = require('fs');
const path = require('path');

// skill_ids checkbox'lari — 0, 1 veya daha fazla olabilir
// Hep dizi olarak dondur
function normalizeSkillIds(body) {
  if (!body.skill_ids) return [];
  return Array.isArray(body.skill_ids) ? body.skill_ids : [body.skill_ids];
}

// URL bos degilse ve protokolu yoksa 'https://' ekle
function normalizeUrl(url) {
  if (!url || !url.trim()) return null;
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return 'https://' + trimmed;
}

// req.body'deki url alanlarini duzelt
function normalizeUrls(body) {
  body.project_url = normalizeUrl(body.project_url);
  body.github_url = normalizeUrl(body.github_url);
}

// GET /admin/projects — liste
exports.list = async (req, res) => {
  const projects = await Project.getAll();
  res.render('admin/projects/list', {
    title: 'Projeler',
    projects,
    msg: req.query.msg || null
  });
};

// GET /admin/projects/new — yeni proje formu
exports.newForm = async (req, res) => {
  const skills = await Skill.getAll();
  res.render('admin/projects/form', {
    title: 'Yeni Proje',
    project: {},
    skills,
    selectedSkillIds: [],
    action: '/admin/projects',
    submitLabel: 'Kaydet',
    error: null
  });
};

// POST /admin/projects — kaydet
// req.file → multer'in eklediği dosya bilgisi (varsa)
exports.create = async (req, res) => {
  try {
    normalizeUrls(req.body);
    // XSS savunmasi — description sanitize et (whitelist tag/attribute)
    if (req.body.description) req.body.description = sanitize.richHtml(req.body.description);
    if (req.file) {
      req.body.cover_image = '/uploads/projects/' + req.file.filename;
    }
    const skillIds = normalizeSkillIds(req.body);
    const newId = await Project.create(req.body);
    await Project.setSkills(newId, skillIds);
    res.redirect('/admin/projects?msg=created');
  } catch (err) {
    const skills = await Skill.getAll();
    res.render('admin/projects/form', {
      title: 'Yeni Proje',
      project: req.body,
      skills,
      selectedSkillIds: normalizeSkillIds(req.body).map(Number),
      action: '/admin/projects',
      submitLabel: 'Kaydet',
      error: err.code === 'ER_DUP_ENTRY'
        ? 'Bu slug zaten kullanilmis.'
        : 'Hata: ' + err.message
    });
  }
};

// GET /admin/projects/:id/edit
exports.editForm = async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) return res.status(404).send('Proje bulunamadi');

  const [skills, selectedSkillIds] = await Promise.all([
    Skill.getAll(),
    Project.getSkillIds(project.id)
  ]);

  res.render('admin/projects/form', {
    title: 'Projeyi Duzenle',
    project,
    skills,
    selectedSkillIds,
    action: `/admin/projects/${project.id}`,
    submitLabel: 'Guncelle',
    error: null
  });
};

// POST /admin/projects/:id — guncelle
exports.update = async (req, res) => {
  try {
    normalizeUrls(req.body);
    if (req.body.description) req.body.description = sanitize.richHtml(req.body.description);
    const existing = await Project.findById(req.params.id);
    if (!existing) return res.status(404).send('Proje bulunamadi');

    // Yeni dosya yuklendiyse:
    //   1) req.body.cover_image'i yeni path'e ata
    //   2) Eski dosyayi diskten sil (varsa)
    if (req.file) {
      req.body.cover_image = '/uploads/projects/' + req.file.filename;

      if (existing.cover_image && existing.cover_image.startsWith('/uploads/')) {
        const oldPath = path.join(__dirname, '..', '..', 'public', existing.cover_image);
        fs.unlink(oldPath, () => {}); // hata olsa da devam et
      }
    } else {
      // Dosya yuklenmedi — mevcut cover_image'i koru
      req.body.cover_image = existing.cover_image;
    }

    const skillIds = normalizeSkillIds(req.body);
    await Project.update(req.params.id, req.body);
    await Project.setSkills(req.params.id, skillIds);
    res.redirect('/admin/projects?msg=updated');
  } catch (err) {
    const skills = await Skill.getAll();
    res.render('admin/projects/form', {
      title: 'Projeyi Duzenle',
      project: { id: req.params.id, ...req.body },
      skills,
      selectedSkillIds: normalizeSkillIds(req.body).map(Number),
      action: `/admin/projects/${req.params.id}`,
      submitLabel: 'Guncelle',
      error: err.code === 'ER_DUP_ENTRY'
        ? 'Bu slug zaten kullanilmis.'
        : 'Hata: ' + err.message
    });
  }
};

// POST /admin/projects/:id/delete
exports.remove = async (req, res) => {
  const existing = await Project.findById(req.params.id);
  if (existing && existing.cover_image && existing.cover_image.startsWith('/uploads/')) {
    const oldPath = path.join(__dirname, '..', '..', 'public', existing.cover_image);
    fs.unlink(oldPath, () => {}); // dosyayi da sil
  }
  await Project.delete(req.params.id);
  res.redirect('/admin/projects?msg=deleted');
};
