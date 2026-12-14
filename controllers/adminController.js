const User = require('../models/User');
const bcrypt = require('bcrypt');

const AUTH_LAYOUT = 'layouts/adminAuth';

// Timing attack korumasi icin dummy hash — user yok durumunda bile
// bcrypt.compare calistirip zaman farkini kapatiyoruz (user enumeration engel).
// Bu bir "fake" hash — uzerine hicbir sifre eslesmez.
const DUMMY_HASH = '$2b$12$aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';

exports.getLogin = (req, res) => {
  res.render('admin/login', {
    title: 'Giriş',
    error: null,
    layout: AUTH_LAYOUT
  });
};

exports.postLogin = async (req, res, next) => {
  try {
    const { username, password } = req.body;

    const user = await User.findByUsername(username);

    // User yoksa bile bcrypt.compare calistirarak zaman farkini kapat
    // Hem user enumeration engeli hem defense-in-depth
    const correct = user
      ? await bcrypt.compare(password, user.password_hash)
      : (await bcrypt.compare(password, DUMMY_HASH), false);

    if (!user || !correct) {
      return res.status(401).render('admin/login', {
        title: 'Giriş',
        error: 'Kullanıcı adı veya şifre hatalı',
        layout: AUTH_LAYOUT
      });
    }

    // Session fixation korumasi — login oncesi session cookie'yi regenerate et
    // Bu bastaki anonim session'u bırakıp yeni bir session ID uretir
    req.session.regenerate((err) => {
      if (err) return next(err);
      req.session.userId = user.id;
      req.session.save((err) => {
        if (err) return next(err);
        res.redirect('/admin');
      });
    });
  } catch (err) {
    next(err);
  }
};

exports.logout = (req, res) => {
  req.session.destroy(() => {
    res.redirect('/');
  });
};

exports.dashboard = (req, res) => {
  res.render('admin/dashboard', {
    title: 'Dashboard'
  });
};
