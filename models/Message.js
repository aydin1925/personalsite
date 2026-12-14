// models/Message.js
// Contact formundan gelen mesajlar

const db = require('../config/db');

// Yeni mesaj olustur (contact formundan cagirilir)
exports.create = async ({ name, email, subject, body }) => {
  const [result] = await db.query(
    `INSERT INTO messages (name, email, subject, body) VALUES (?, ?, ?, ?)`,
    [name, email, subject, body]
  );
  return result.insertId;
};

// ============================================================
// ADMIN
// ============================================================

// Tum mesajlar (en yeni ustte)
exports.getAll = async () => {
  const [rows] = await db.query(
    `SELECT * FROM messages ORDER BY created_at DESC`
  );
  return rows;
};

// Okunmamis mesaj sayisi (dashboard'da badge icin)
exports.countUnread = async () => {
  const [rows] = await db.query(
    `SELECT COUNT(*) AS n FROM messages WHERE is_read = 0`
  );
  return rows[0].n;
};

// Tek mesaj
exports.findById = async (id) => {
  const [rows] = await db.query(
    `SELECT * FROM messages WHERE id = ? LIMIT 1`,
    [id]
  );
  return rows[0];
};

// Okundu isaretle
exports.markRead = async (id) => {
  const [result] = await db.query(
    `UPDATE messages SET is_read = 1 WHERE id = ?`,
    [id]
  );
  return result.affectedRows;
};

// Sil
exports.delete = async (id) => {
  const [result] = await db.query(
    `DELETE FROM messages WHERE id = ?`,
    [id]
  );
  return result.affectedRows;
};
