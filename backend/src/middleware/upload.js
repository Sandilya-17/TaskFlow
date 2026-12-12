const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const directory = path.resolve(
  __dirname, '../../uploads/tasks'
);

fs.mkdirSync(directory, { recursive: true });

const allowed = new Map([
  ['.pdf', 'application/pdf'],
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.webp', 'image/webp'],
  ['.txt', 'text/plain'],
  ['.csv', 'text/csv'],
  ['.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  ['.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  ['.pptx', 'application/vnd.openxmlformats-officedocument.presentationml.presentation']
]);

const storage = multer.diskStorage({
  destination: directory,
  filename(req, file, callback) {
    callback(null, crypto.randomUUID());
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1,
    fields: 5,
    parts: 6
  },
  fileFilter(req, file, callback) {
    const extension = path.extname(
      file.originalname
    ).toLowerCase();

    if (
      !allowed.has(extension) ||
      allowed.get(extension) !== file.mimetype
    ) {
      const error = new Error('Unsupported file type');
      error.status = 400;
      return callback(error);
    }

    callback(null, true);
  }
});

module.exports = { upload, directory };
