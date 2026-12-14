// models/Setting.js
// Key-value site ayarlari

const db = require('../config/db');

// Tum ayarlari obje olarak dondur: { site_name: 'X', github_url: '...' }
exports.getAll = async () => {
  const [rows] = await db.query('SELECT `key`, `value` FROM settings');
  const map = {};
  for (const row of rows) {
    map[row.key] = row.value;
  }
  return map;
};

// Tek ayar cek
exports.get = async (key) => {
  const [rows] = await db.query(
    'SELECT `value` FROM settings WHERE `key` = ? LIMIT 1',
    [key]
  );
  return rows[0] ? rows[0].value : null;
};

// Tek ayar guncelle veya ekle (upsert)
// INSERT ... ON DUPLICATE KEY UPDATE = MySQL'in upsert sozdizimi
exports.set = async (key, value) => {
  await db.query(
    `INSERT INTO settings (\`key\`, \`value\`) VALUES (?, ?)
     ON DUPLICATE KEY UPDATE \`value\` = VALUES(\`value\`)`,
    [key, value]
  );
};

// Bir seferde birden fazla ayari guncelle (admin formu icin)
// Obje ile cagrilir: { site_name: 'X', footer_text: 'Y', ... }
exports.setMany = async (obj) => {
  for (const [key, value] of Object.entries(obj)) {
    await exports.set(key, value);
  }
};

// Tum ayarlari app.locals'a yerlestir — templete'ler direkt erisebilir
// Bu fonksiyonu:
//  - Sunucu ilk basladiginda (app.js)
//  - Admin ayarlari degistirdiginde (settings controller)
// cagiriyoruz — boylece app.locals hep taze
exports.loadIntoLocals = async (app) => {
  const all = await exports.getAll();
  // Her ayari camelCase yap, tempete'te <%= siteName %> gibi kullanalim
  for (const [key, value] of Object.entries(all)) {
    app.locals[toCamelCase(key)] = value;
  }
  // Ayrica bir buttonlu erisim: app.locals.settings.site_name
  app.locals.settings = all;
};

// snake_case -> camelCase
function toCamelCase(str) {
  return str.replace(/_([a-z])/g, (_, ch) => ch.toUpperCase());
}
