// lib/telegram.js
// Telegram Bot API ile mesaj gonderme servisi
// Node 18+ built-in fetch kullaniyoruz — ekstra paket yok

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const CHAT_ID   = process.env.TELEGRAM_CHAT_ID;

/**
 * Bir kullaniciya (chat_id) Telegram mesaji gonder.
 *
 * @param {string} text - HTML olabilir (parse_mode: HTML)
 * @param {object} options - ek Telegram parametreleri (opsiyonel)
 * @returns {Promise<boolean>} basarili mi?
 */
exports.sendMessage = async (text, options = {}) => {
  // .env eksikse sessizce cik — geliştirme sirasinda Telegram yoksa uygulamayi kirmasin
  if (!BOT_TOKEN || !CHAT_ID) {
    console.warn('[telegram] BOT_TOKEN veya CHAT_ID eksik, mesaj gonderilmedi.');
    return false;
  }

  const url = `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: CHAT_ID,
        text,
        parse_mode: 'HTML',            // <b>, <i>, <a href> destekli
        disable_web_page_preview: true, // link onizleme kapali (daha temiz)
        ...options                     // cagiran ek param verebilir
      })
    });

    const data = await response.json();

    if (!data.ok) {
      console.error('[telegram] API hatasi:', data.description);
      return false;
    }
    return true;
  } catch (err) {
    // Network hatasi, DNS problemi vs. — bunlari uygulamayi kirmadan gecelim
    console.error('[telegram] Fetch hatasi:', err.message);
    return false;
  }
};

/**
 * Contact form bildirimi icin ozelleşmiş yardımcı — sik kullanacagiz
 */
exports.notifyNewMessage = async ({ name, email, subject, body }) => {
  const text =
    `<b>Yeni Mesaj</b>\n\n` +
    `<b>Isim:</b> ${escapeHtml(name)}\n` +
    `<b>E-posta:</b> ${escapeHtml(email)}\n` +
    (subject ? `<b>Konu:</b> ${escapeHtml(subject)}\n` : '') +
    `\n${escapeHtml(body)}`;

  return exports.sendMessage(text);
};

// Kullanicidan gelen metni Telegram HTML modu icin escape et
// (<b> gibi kendi tag'larimiz calisirken kullanici tag'lari bozmasin diye)
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
