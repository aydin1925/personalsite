// models/Skill.js

const db = require('../config/db');

// ============================================================
// PUBLIC — sadece gorunur yetenekler
// ============================================================

exports.getVisible = async () => {
  const [rows] = await db.query(
    `SELECT * FROM skills
      WHERE is_visible = 1
      ORDER BY category ASC, display_order ASC, name ASC`
  );
  return rows;
};

// Kategori bazinda grupla — her skill'in projects dizisi de dolu geliyor
exports.getGroupedByCategoryWithProjects = async () => {
  const skills = await exports.getVisible();
  if (skills.length === 0) return {};

  // Skill ID'leri
  const skillIds = skills.map(s => s.id);
  const placeholders = skillIds.map(() => '?').join(',');

  // Her skill'in kullanildigi projeleri tek sorguyla cek
  const [rows] = await db.query(
    `SELECT ps.skill_id, p.title, p.slug
       FROM project_skills ps
       JOIN projects p ON p.id = ps.project_id
      WHERE ps.skill_id IN (${placeholders}) AND p.is_visible = 1
      ORDER BY p.display_order ASC, p.created_at DESC`,
    skillIds
  );

  // skill_id → [projects] map
  const projectsBySkill = {};
  for (const r of rows) {
    if (!projectsBySkill[r.skill_id]) projectsBySkill[r.skill_id] = [];
    projectsBySkill[r.skill_id].push({ title: r.title, slug: r.slug });
  }

  // Skill'lere projects alanini ekle ve kategori bazinda grupla
  const grouped = {};
  for (const skill of skills) {
    skill.projects = projectsBySkill[skill.id] || [];
    const cat = skill.category || 'Diger';
    if (!grouped[cat]) grouped[cat] = [];
    grouped[cat].push(skill);
  }
  return grouped;
};

// ============================================================
// ADMIN
// ============================================================

exports.getAll = async () => {
  const [rows] = await db.query(
    `SELECT * FROM skills ORDER BY category ASC, display_order ASC, name ASC`
  );
  return rows;
};

exports.findById = async (id) => {
  const [rows] = await db.query(
    `SELECT * FROM skills WHERE id = ? LIMIT 1`,
    [id]
  );
  return rows[0];
};

exports.create = async ({ name, category, icon, display_order, is_visible }) => {
  const [result] = await db.query(
    `INSERT INTO skills (name, category, icon, display_order, is_visible)
     VALUES (?, ?, ?, ?, ?)`,
    [
      name,
      category || null,
      icon || null,
      Number(display_order) || 0,
      is_visible ? 1 : 0
    ]
  );
  return result.insertId;
};

exports.update = async (id, { name, category, icon, display_order, is_visible }) => {
  const [result] = await db.query(
    `UPDATE skills SET name = ?, category = ?, icon = ?,
                       display_order = ?, is_visible = ?
      WHERE id = ?`,
    [
      name,
      category || null,
      icon || null,
      Number(display_order) || 0,
      is_visible ? 1 : 0,
      id
    ]
  );
  return result.affectedRows;
};

exports.delete = async (id) => {
  const [result] = await db.query(`DELETE FROM skills WHERE id = ?`, [id]);
  return result.affectedRows;
};
