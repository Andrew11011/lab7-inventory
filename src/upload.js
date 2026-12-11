const crypto = require('crypto');
const fs = require('fs/promises');
const multer = require('multer');

const ALLOWED_MIME_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

function createUpload(photoDir) {
  const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, photoDir),
    filename: (req, file, cb) => {
      const ext = ALLOWED_MIME_TYPES[file.mimetype] || '';
      cb(null, `${crypto.randomUUID()}${ext}`);
    },
  });

  return multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
      if (!ALLOWED_MIME_TYPES[file.mimetype]) {
        const err = new Error('Only image files (jpeg, png, webp, gif) are allowed');
        err.status = 400;
        return cb(err);
      }
      return cb(null, true);
    },
  });
}

async function removeFileSafe(filePath) {
  if (!filePath) return;
  try {
    await fs.unlink(filePath);
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
}

module.exports = { createUpload, removeFileSafe };