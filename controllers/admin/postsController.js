// controllers/admin/postsController.js
// Admin: blog yazilari CRUD

const Post = require('../../models/Post');

// GET /admin/posts — tum yazilar (draft dahil)
exports.list = async (req, res) => {
  const posts = await Post.getAll();
  res.render('admin/posts/list', {
    title: 'Blog Yazilari',
    posts,
    msg: req.query.msg || null   // ?msg=created / updated / deleted
  });
};

// GET /admin/posts/new — yeni yazi formu
exports.newForm = (req, res) => {
  res.render('admin/posts/form', {
    title: 'Yeni Yazi',
    post: {},                    // bos obje — form bos gelir
    action: '/admin/posts',      // form buraya POST edilecek
    submitLabel: 'Kaydet',
    error: null
  });
};

const sanitize = require('../../lib/sanitize');

// POST /admin/posts — yeni yaziyi kaydet
exports.create = async (req, res) => {
  try {
    // XSS savunmasi — content whitelist tag/attribute ile temizlenir
    if (req.body.content) req.body.content = sanitize.richHtml(req.body.content);
    await Post.create(req.body);
    res.redirect('/admin/posts?msg=created');
  } catch (err) {
    // Ornek: slug uniqueness ihlali
    res.render('admin/posts/form', {
      title: 'Yeni Yazi',
      post: req.body,            // formu tekrar goster, degerleri koru
      action: '/admin/posts',
      submitLabel: 'Kaydet',
      error: err.code === 'ER_DUP_ENTRY'
        ? 'Bu slug zaten kullanilmis. Farkli bir slug dene.'
        : 'Bir hata olustu: ' + err.message
    });
  }
};

// GET /admin/posts/:id/edit — duzenleme formu
exports.editForm = async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).send('Yazi bulunamadi');

  res.render('admin/posts/form', {
    title: 'Yaziyi Duzenle',
    post,                                       // dolu obje
    action: `/admin/posts/${post.id}`,          // POST buraya
    submitLabel: 'Guncelle',
    error: null
  });
};

// POST /admin/posts/:id — guncellemeyi kaydet
exports.update = async (req, res) => {
  try {
    if (req.body.content) req.body.content = sanitize.richHtml(req.body.content);
    const affected = await Post.update(req.params.id, req.body);
    if (affected === 0) return res.status(404).send('Yazi bulunamadi');
    res.redirect('/admin/posts?msg=updated');
  } catch (err) {
    res.render('admin/posts/form', {
      title: 'Yaziyi Duzenle',
      post: { id: req.params.id, ...req.body }, // id'yi de koy ki form action dogru olsun
      action: `/admin/posts/${req.params.id}`,
      submitLabel: 'Guncelle',
      error: err.code === 'ER_DUP_ENTRY'
        ? 'Bu slug zaten kullanilmis.'
        : 'Bir hata olustu: ' + err.message
    });
  }
};

// POST /admin/posts/:id/delete — sil
exports.remove = async (req, res) => {
  await Post.delete(req.params.id);
  res.redirect('/admin/posts?msg=deleted');
};
