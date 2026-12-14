// .env'yi çağır
require('dotenv').config();

// Veritabanını çağır
const db = require('../config/db');

async function test() {
    try{
        // Basit sorgu
        const [rows] = await db.query('SELECT 1 + 1 AS sonuc');
        console.log('Bağlantı çalışıyor...');
        console.log('Cevap: ', rows);
    }
    catch(err) {
        console.log('Bağlantı çalışmıyor...');
        console.log(err.message);
    }
}

test();