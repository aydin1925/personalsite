// models/Project.js
// Projelerle ilgili tum DB sorgulari

const db = require('../config/db');

// ============================================================
// PUBLIC (site tarafi) — sadece gorunur projeler
// ============================================================

exports.getAllVisible = async () => {
  const [rows] = await db.query(
    `SELECT * FROM projects
      WHERE is_visible = 1
      ORDER BY display_order ASC, created_at DESC`
  );
  return rows;
};

exports.findBySlug = async (slug) => {
  const [rows] = await db.query(
    `SELECT * FROM projects
      WHERE slug = ? AND is_visible = 1
      LIMIT 1`,
    [slug]
  );
  return rows[0];
};

// ============================================================
// ADMIN tarafi — tum projeler (gizli dahil), CRUD
// ============================================================

exports.getAll = async () => {
  const [rows] = await db.query(
    `SELECT id, title, slug, tech_stack, cover_image, is_visible, display_order, created_at
       FROM projects
      ORDER BY display_order ASC, created_at DESC`
  );
  return rows;
};

exports.findById = async (id) => {
  const [rows] = await db.query(
    `SELECT * FROM projects WHERE id = ? LIMIT 1`,
    [id]
  );
  return rows[0];
};

exports.create = async ({
  title, meta_title, slug, description, meta_description,
  cover_image, og_image, project_url, github_url, tech_stack,
  display_order, is_visible, is_private
}) => {
  const [result] = await db.query(
    `INSERT INTO projects
      (title, meta_title, slug, description, meta_description,
       cover_image, og_image, project_url, github_url, tech_stack,
       display_order, is_visible, is_private)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      title,
      meta_title || null,
      slug,
      description,
      meta_description || null,
      cover_image || null,
      og_image || null,
      project_url || null,
      github_url || null,
      tech_stack || null,
      Number(display_order) || 0,
      is_visible ? 1 : 0,
      is_private ? 1 : 0
    ]
  );
  return result.insertId;
};

exports.update = async (id, {
  title, meta_title, slug, description, meta_description,
  cover_image, og_image, project_url, github_url, tech_stack,
  display_order, is_visible, is_private
}) => {
  const [result] = await db.query(
    `UPDATE projects
        SET title = ?, meta_title = ?, slug = ?,
            description = ?, meta_description = ?,
            cover_image = ?, og_image = ?,
            project_url = ?, github_url = ?, tech_stack = ?,
            display_order = ?, is_visible = ?, is_private = ?
      WHERE id = ?`,
    [
      title,
      meta_title || null,
      slug,
      description,
      meta_description || null,
      cover_image || null,
      og_image || null,
      project_url || null,
      github_url || null,
      tech_stack || null,
      Number(display_order) || 0,
      is_visible ? 1 : 0,
      is_private ? 1 : 0,
      id
    ]
  );
  return result.affectedRows;
};

exports.delete = async (id) => {
  const [result] = await db.query(
    `DELETE FROM projects WHERE id = ?`,
    [id]
  );
  return result.affectedRows;
};

// ============================================================
// Project <-> Skill iliskisi (many-to-many)
// ============================================================

// Bu proje icin skill ID dizisi cek — form icin
exports.getSkillIds = async (projectId) => {
  const [rows] = await db.query(
    `SELECT skill_id FROM project_skills WHERE project_id = ?`,
    [projectId]
  );
  return rows.map(r => r.skill_id);
};

// Bir projeye baglanan skill'leri (isim/icon dahil) cek — public detay icin
exports.getSkills = async (projectId) => {
  const [rows] = await db.query(
    `SELECT s.*
       FROM project_skills ps
       JOIN skills s ON s.id = ps.skill_id
      WHERE ps.project_id = ? AND s.is_visible = 1
      ORDER BY s.category ASC, s.name ASC`,
    [projectId]
  );
  return rows;
};

// Bir projenin skill iliskisini set et — mevcutlari sil, yenilerini ekle
exports.setSkills = async (projectId, skillIds) => {
  // Once eski iliskiyi sil
  await db.query(`DELETE FROM project_skills WHERE project_id = ?`, [projectId]);

  // Yeni iliski yoksa cik
  if (!skillIds || skillIds.length === 0) return;

  // Toplu insert
  const values = skillIds.map(sid => [projectId, Number(sid)]);
  await db.query(
    `INSERT INTO project_skills (project_id, skill_id) VALUES ?`,
    [values]
  );
};
