// lib/sanitize.js
// HTML icerik icin whitelist tabanli sanitization (XSS savunmasi).
// Admin tarafindan girilen zengin metin (blog, hakkimda) depolama oncesi
// bu fonksiyondan gecer — ele gecirilmis admin hesabi bile <script>,
// onerror, javascript: gibi tehlikeli payload enjekte edemez.

const sanitizeHtml = require('sanitize-html');

// Zengin HTML icin — blog yazilari, hakkimda icerigi
exports.richHtml = (dirty) => {
  if (dirty === null || dirty === undefined) return '';
  return sanitizeHtml(String(dirty), {
    allowedTags: [
      'p', 'br', 'strong', 'em', 'b', 'i', 'u', 's',
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'ul', 'ol', 'li',
      'blockquote', 'code', 'pre',
      'a', 'img', 'hr',
      'figure', 'figcaption',
      'table', 'thead', 'tbody', 'tr', 'td', 'th',
      'span', 'div'
    ],
    allowedAttributes: {
      'a': ['href', 'target', 'rel', 'title'],
      'img': ['src', 'alt', 'title', 'width', 'height'],
      '*': ['class']  // Tailwind/EJS class'larina izin
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowedSchemesByTag: { img: ['http', 'https', 'data'] },
    // Tum <a> tag'lerine rel="noopener noreferrer" + target="_blank" ekle
    transformTags: {
      'a': sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' }, true)
    }
  });
};

// Sade metin — HTML yazilabilir alanlarda bile HTML'i strip et.
// Project description gibi "metin ama \n → paragraf" durumlar icin.
// Sonucu safe ama hala \n karakterleri korunur.
exports.plainText = (dirty) => {
  if (dirty === null || dirty === undefined) return '';
  return sanitizeHtml(String(dirty), {
    allowedTags: [],
    allowedAttributes: {}
  });
};

// Proje aciklamasi icin ozel: HTML strip + \n korunarak paragraflara donustur.
// render tarafinda <%- %> ile basilabilir (artik guvenli).
exports.plainToParagraphs = (dirty) => {
  const text = exports.plainText(dirty);
  if (!text) return '';
  // HTML entity escape et (& < > " ')
  const escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
  // Cift \n paragraf ayracı, tek \n <br>
  const paragraphs = escaped.split(/\n\n+/).map(p => '<p>' + p.replace(/\n/g, '<br>') + '</p>');
  return paragraphs.join('');
};
