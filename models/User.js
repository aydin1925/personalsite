// DB import ediyorum
const db = require('../config/db');

// findByUsername fonksiyonumu yazıyorum
exports.findByUsername = async (username) => {
    const [rows] = await db.query(
        `SELECT * FROM users WHERE username = ?`,
        [username]
    );
    return rows[0];
};