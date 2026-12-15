// controllers/homeController.js
// Anasayfa ve genel sayfalarin "isini" yapan fonksiyonlar

const Post = require('../models/Post');
const Message = require('../models/Message');
const Skill = require('../models/Skill');
const Setting = require('../models/Setting');
const Project = require('../models/Project');
const telegram = require('../lib/telegram');

exports.index = async (req, res) => {
  const posts = await Post.getRecent(3);
  const allProjects = await Project.getAllVisible();
  const projects = allProjects.slice(0, 6);
  const settings = await Setting.getAll();

  res.render('pages/home', {
    title: 'Aydın Şahin — Backend & Full-stack',
    name: 'Aydın Şahin',
    posts,
    projects,
    email: settings.contact_email || 'info@aydinsahin.dev',
    githubUrl: settings.github_url || 'https://github.com/aydin1925',
    linkedinUrl: settings.linkedin_url || 'https://linkedin.com/in/aydinsahin1925',
    instagramUrl: settings.instagram_url || 'https://instagram.com/aydinsahin.dev',
    profilePic: settings.profile_pic_url || '/images/profile-pic.png'
  });
};

exports.about = async (req, res) => {
  const settings = await Setting.getAll();
  res.render('pages/about', {
    title: 'Hakkımda',
    aboutContent: settings.about_content || '',
    cvTrUrl: settings.cv_tr_url || null,
    cvEnUrl: settings.cv_en_url || null,
    githubUrl: settings.github_url || 'https://github.com/aydin1925',
    linkedinUrl: settings.linkedin_url || 'https://linkedin.com/in/aydinsahin1925',
    profilePic: settings.profile_pic_url || '/images/profile-pic.png'
  });
};

exports.skills = async (req, res) => {
  const grouped = await Skill.getGroupedByCategoryWithProjects();
  res.render('pages/skills', {
    title: 'Yetenekler',
    grouped
  });
};

exports.contact = async (req, res) => {
  const settings = await Setting.getAll();
  res.render('pages/contact', {
    title: 'İletişim',
    email: settings.contact_email || 'info@aydinsahin.dev',
    githubUrl: settings.github_url || 'https://github.com/aydin1925',
    linkedinUrl: settings.linkedin_url || 'https://linkedin.com/in/aydinsahin1925',
    instagramUrl: settings.instagram_url || 'https://instagram.com/aydinsahin.dev',
    sent: req.query.sent === '1'
  });
};

exports.contactPost = async (req, res, next) => {
  const { name, email, subject, body } = req.body;

  // Minimum input dogrulama — sanitizer yok, en azindan bos/uzunluk kontrol
  if (!name || !email || !body) {
    const msg = 'Ad, e-posta ve mesaj zorunlu alanlardir.';
    if (req.get('accept')?.includes('application/json')) {
      return res.status(400).json({ ok: false, error: msg });
    }
    return res.status(400).send(msg);
  }
  if (name.length > 100 || email.length > 200 || (subject && subject.length > 200) || body.length > 5000) {
    const msg = 'Alanlardan biri cok uzun.';
    if (req.get('accept')?.includes('application/json')) {
      return res.status(400).json({ ok: false, error: msg });
    }
    return res.status(400).send(msg);
  }

  const wantsJson = req.get('accept')?.includes('application/json');

  try {
    await Message.create({ name, email, subject, body });
    telegram.notifyNewMessage({ name, email, subject, body }); // fire-and-forget

    if (wantsJson) return res.json({ ok: true });
    res.redirect('/contact?sent=1');
  } catch (err) {
    // Global error handler'a devret — kullanici dostu mesaj orada
    next(err);
  }
};