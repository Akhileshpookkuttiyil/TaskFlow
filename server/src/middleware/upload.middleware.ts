import crypto from 'node:crypto';
import fs from 'node:fs';
import fsPromises from 'node:fs/promises';
import path from 'node:path';
import multer from 'multer';
import { ApiError } from '../utils/ApiError';

export const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');
export const MAX_ATTACHMENT_SIZE = 5 * 1024 * 1024; // 5 MB

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'text/plain',
  'text/csv',
  'application/csv',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]);

const ALLOWED_EXTENSIONS = new Set([
  '.pdf',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.txt',
  '.csv',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
]);

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

export const resolveUploadPath = (filename: string): string =>
  path.join(UPLOADS_DIR, path.basename(filename));

export const removeUploadedFile = async (filename: string): Promise<void> => {
  try {
    await fsPromises.unlink(resolveUploadPath(filename));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
      console.error(`Failed to remove uploaded file "${filename}":`, err);
    }
  }
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

const fileFilter: multer.Options['fileFilter'] = (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (ALLOWED_MIME_TYPES.has(file.mimetype) && ALLOWED_EXTENSIONS.has(ext)) {
    cb(null, true);
    return;
  }

  cb(
    new ApiError(
      400,
      'INVALID_FILE_TYPE',
      'Unsupported file type. Allowed formats: PDF, PNG, JPG, WEBP, TXT, CSV, DOC, DOCX, XLS, XLSX'
    )
  );
};

export const uploadTaskFile = multer({
  storage,
  limits: { fileSize: MAX_ATTACHMENT_SIZE },
  fileFilter,
});
