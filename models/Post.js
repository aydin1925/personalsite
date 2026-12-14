// models/Post.js
// Blog yazilariyla ilgili tum DB sorgulari burada.

const db = require('../config/db');

// ============================================================
// PUBLIC (site tarafi) — sadece yayinlanmis yazilar
// ============================================================

// Yayinlanmis son N yaziyi getir (anasayfa)
exports.getRecent = async (limit = 3) => {
  const [rows] = await db.query(
    `SELECT id, title, slug, excerpt, published_at
       FROM posts
      WHERE published = 1
      ORDER BY published_at DESC
      LIMIT ?`,
    [limit]
  );
  return rows;
};

// Yayinlanmis tum yazilar (/blog listesi)
exports.getAllPublished = async () => {
  const [rows] = await db.query(
    `SELECT id, title, slug, excerpt, published_at
       FROM posts
      WHERE published = 1
      ORDER BY published_at DESC`
  );
  return rows;
};

// Slug ile tek yayinlanmis yazi (/blog/:slug)
exports.findBySlug = async (slug) => {
  const [rows] = await db.query(
    `SELECT * FROM posts
      WHERE slug = ? AND published = 1
      LIMIT 1`,
    [slug]
  );
  return rows[0];
};

// ============================================================
// ADMIN tarafi — tum yazilar (draft dahil), CRUD
// ============================================================

// TUM yazilari getir (draft dahil) — admin listesi
exports.getAll = async () => {
  const [rows] = await db.query(
    `SELECT id, title, slug, excerpt, published, published_at, created_at, updated_at
       FROM posts
      ORDER BY created_at DESC`
  );
  return rows;
};

// ID ile tek yazi (draft dahil) — edit formunu doldurmak icin
exports.findById = async (id) => {
  const [rows] = await db.query(
    `SELECT * FROM posts WHERE id = ? LIMIT 1`,
    [id]
  );
  return rows[0];
};

// Yeni yazi olustur
exports.create = async ({ title, meta_title, slug, excerpt, meta_description, content, cover_image, og_image, published }) => {
  const publishedAt = Number(published) === 1 ? new Date() : null;

  const [result] = await db.query(
    `INSERT INTO posts
       (title, meta_title, slug, excerpt, meta_description, content, cover_image, og_image, published, published_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      title,
      meta_title || null,
      slug,
      excerpt || null,
      meta_description || null,
      content,
      cover_image || null,
      og_image || null,
      published ? 1 : 0,
      publishedAt
    ]
  );
  return result.insertId;
};

// Yazi guncelle
exports.update = async (id, { title, meta_title, slug, excerpt, meta_description, content, cover_image, og_image, published }) => {
  const existing = await exports.findById(id);
  if (!existing) return 0;

  // published_at akilli yonetimi (bkz. yorum: draft->publish ilk kez NOW, publish->publish eskiyi koru, publish->draft null)
  let publishedAt;
  if (Number(published) === 1) {
    publishedAt = existing.published_at ?? new Date();
  } else {
    publishedAt = null;
  }

  const [result] = await db.query(
    `UPDATE posts
        SET title = ?, meta_title = ?, slug = ?,
            excerpt = ?, meta_description = ?,
            content = ?,
            cover_image = ?, og_image = ?,
            published = ?, published_at = ?
      WHERE id = ?`,
    [
      title,
      meta_title || null,
      slug,
      excerpt || null,
      meta_description || null,
      content,
      cover_image || null,
      og_image || null,
      published ? 1 : 0,
      publishedAt,
      id
    ]
  );
  return result.affectedRows;
};

// Yazi sil
exports.delete = async (id) => {
  const [result] = await db.query(
    `DELETE FROM posts WHERE id = ?`,
    [id]
  );
  return result.affectedRows;
};
