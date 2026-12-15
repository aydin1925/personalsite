// middlewares/upload.js
// Multer factory — subfolder ve dosya turu parametresi ile esnek upload

const multer = require('multer');
const path = require('path');
const fs = require('fs');

const DEFAULT_IMAGE_MIMES = [
  'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'
];

/**
 * @param {string} subfolder — public/uploads/<subfolder>/
 * @param {object} options
 *   - allowedMimes: string[]  (default: image types)
 *   - maxSizeMB:    number    (default: 5)
 */
function createUpload(subfolder, options = {}) {
  const allowedMimes = options.allowedMimes || DEFAULT_IMAGE_MIMES;
  const maxSize = (options.maxSizeMB || 5) * 1024 * 1024;

  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      const dir = path.join(__dirname, '..', 'public', 'uploads', subfolder);
      fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (req, file, cb) => {
      const timestamp = Date.now();
      const ext = path.extname(file.originalname).toLowerCase();
      const nameOnly = path.basename(file.originalname, ext)
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '-')
        .replace(/-+/g, '-')
        .slice(0, 40);
      cb(null, `${timestamp}-${nameOnly}${ext}`);
    }
  });

  const fileFilter = (req, file, cb) => {
    if (allowedMimes.includes(file.mimetype)) cb(null, true);
    else cb(new Error(`Bu dosya turu kabul edilmiyor: ${file.mimetype}`), false);
  };

  return multer({ storage, fileFilter, limits: { fileSize: maxSize } });
}

// /admin/about form — hem PDF (CV) hem image (profil fotosu) alir.
// Multer tek instance ile tum field'lari isler; destination ve mime kontrolu
// field'e gore dinamik ayarlanir.
const aboutUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      const sub = file.fieldname === 'profile_pic' ? 'profile' : 'cv';
      const dir = path.join(__dirname, '..', 'public', 'uploads', sub);
      fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (req, file, cb) => {
      const ts = Date.now();
      const ext = path.extname(file.originalname).toLowerCase();
      const name = path.basename(file.originalname, ext)
        .toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-').slice(0, 40);
      cb(null, `${ts}-${name}${ext}`);
    }
  }),
  fileFilter: (req, file, cb) => {
    if (file.fieldname === 'profile_pic') {
      if (DEFAULT_IMAGE_MIMES.includes(file.mimetype)) return cb(null, true);
      return cb(new Error('Profil fotosu image olmali: ' + file.mimetype), false);
    }
    // cv_tr, cv_en
    if (file.mimetype === 'application/pdf') return cb(null, true);
    cb(new Error('CV PDF olmali: ' + file.mimetype), false);
  },
  limits: { fileSize: 10 * 1024 * 1024 }  // 10MB (en buyuk CV icin)
});

module.exports = {
  createUpload,
  projectUpload: createUpload('projects'),
  skillUpload:   createUpload('skills'),
  profileUpload: createUpload('profile', { maxSizeMB: 3 }),
  cvUpload:      createUpload('cv', {
    allowedMimes: ['application/pdf'],
    maxSizeMB: 10
  }),
  aboutUpload                                // /admin/about combined (image + pdf)
};
