'use strict';

/**
 * Secure upload handling:
 *  - files are written with random names (no user-controlled path/extension) outside the web root
 *  - size & count limits
 *  - declared MIME type must be on the allow-list AND match the file's magic bytes
 *  - SHA-256 is computed for integrity / de-duplication
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const config = require('../config');
const ApiError = require('../utils/ApiError');

fs.mkdirSync(config.upload.dir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, config.upload.dir),
  filename: (req, file, cb) => cb(null, crypto.randomUUID()),
});

const upload = multer({
  storage,
  limits: { fileSize: config.upload.maxBytes, files: 5, fields: 10, fieldSize: 10 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!config.upload.allowedMime.includes(file.mimetype)) {
      return cb(new ApiError(415, 'UNSUPPORTED_FILE_TYPE', `File type ${file.mimetype} is not allowed`));
    }
    return cb(null, true);
  },
});

const ZIP_BASED = new Set([
  'application/zip',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
]);

function magicMatches(mime, buf) {
  const starts = (...bytes) => bytes.every((b, i) => buf[i] === b);
  if (mime === 'application/pdf') return buf.slice(0, 5).toString() === '%PDF-';
  if (mime === 'image/png') return starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
  if (mime === 'image/jpeg') return starts(0xff, 0xd8, 0xff);
  if (mime === 'image/gif') return buf.slice(0, 4).toString() === 'GIF8';
  if (ZIP_BASED.has(mime)) return starts(0x50, 0x4b, 0x03, 0x04) || starts(0x50, 0x4b, 0x05, 0x06);
  if (mime.startsWith('text/')) return !buf.includes(0x00); // no binary content in text files
  return false; // unknown types must be explicitly handled here
}

async function inspect(file) {
  const fd = await fs.promises.open(file.path, 'r');
  try {
    const head = Buffer.alloc(Math.min(4096, file.size));
    await fd.read(head, 0, head.length, 0);
    if (!magicMatches(file.mimetype, head)) return null;
  } finally {
    await fd.close();
  }
  const hash = crypto.createHash('sha256');
  await new Promise((resolve, reject) =>
    fs.createReadStream(file.path).on('data', (d) => hash.update(d)).on('end', resolve).on('error', reject)
  );
  return hash.digest('hex');
}

/** Removes uploaded files from disk (used when validation/authorisation fails). */
async function discard(files = []) {
  await Promise.all(files.map((f) => fs.promises.unlink(f.path).catch(() => {})));
}

/** Post-multer verification middleware. */
async function verifyUploads(req, res, next) {
  const files = req.files || [];
  if (!files.length) return next(ApiError.badRequest('No files uploaded (use multipart field "files")'));
  for (const f of files) {
    const sha = await inspect(f);
    if (!sha) {
      await discard(files);
      return next(new ApiError(415, 'UNSUPPORTED_FILE_TYPE', `Content of ${f.originalname} does not match its type`));
    }
    f.sha256 = sha;
  }
  return next();
}

/** Safe absolute path for a stored file name (guards against traversal). */
function storedPath(storedName) {
  if (!/^[0-9a-f-]{36}$/.test(storedName)) throw ApiError.notFound('File');
  const p = path.join(config.upload.dir, storedName);
  if (!p.startsWith(config.upload.dir + path.sep)) throw ApiError.notFound('File');
  return p;
}

module.exports = { upload, verifyUploads, discard, storedPath };
