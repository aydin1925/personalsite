// config/db.js
// MySQL baglanti havuzu (connection pool)
// Bu dosya bir kez yuklenir, tum uygulama boyunca aynı pool kullanilir.

const mysql = require('mysql2');

// Pool'u olustur — .env'den gelen ayarlarla
const pool = mysql.createPool({
  host:            process.env.DB_HOST,
  port:            process.env.DB_PORT,
  user:            process.env.DB_USER,
  password:        process.env.DB_PASSWORD,
  database:        process.env.DB_NAME,

  waitForConnections: true,   // pool doluysa istegi kuyruga al
  connectionLimit:    10,     // ayni anda en fazla 10 baglanti
  queueLimit:         0,      // kuyruk sinirsiz

  charset: 'utf8mb4'          // Turkce karakter + emoji destegi
});

// Pool'u "promise" moduna cevir ki async/await kullanabilelim
// Bu olmasa callback yazmak zorunda kalirdik (eski usul)
module.exports = pool.promise();
