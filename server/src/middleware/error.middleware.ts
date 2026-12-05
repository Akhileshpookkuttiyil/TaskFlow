import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import multer from 'multer';
import { ZodError } from 'zod';
import { ApiError, type ValidationErrorDetail } from '../utils/ApiError';

interface MongoDuplicateKeyError extends Error {
  code: number;
  keyValue?: Record<string, unknown>;
}

const isMongoDuplicateKeyError = (err: unknown): err is MongoDuplicateKeyError => {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: unknown }).code === 11000
  );
};

const isJsonSyntaxError = (err: unknown): err is SyntaxError & { status: number } => {
  return (
    err instanceof SyntaxError &&
    'status' in err &&
    (err as { status?: unknown }).status === 400
  );
};

export const notFound = (req: Request, _res: Response, next: NextFunction): void => {
  next(new ApiError(404, 'NOT_FOUND', `Route not found: ${req.method} ${req.originalUrl}`));
};

export const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  let statusCode = 500;
  let code = 'INTERNAL_SERVER_ERROR';
  let message = 'Internal server error';
  let errors: ValidationErrorDetail[] | undefined;

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
    code = err.code;
    errors = err.details;
  } else if (err instanceof multer.MulterError) {
    statusCode = 400;
    code = err.code;
    message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'File size must be 5 MB or less'
        : err.message || 'File upload failed';
  } else if (err instanceof ZodError) {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Validation failed';
    errors = err.issues.map((issue) => ({
      field: issue.path.join('.') || 'request',
      message: issue.message,
    }));
  } else if (isMongoDuplicateKeyError(err)) {
    statusCode = 409;
    code = 'DUPLICATE_RESOURCE';
    const duplicateFields = err.keyValue ? Object.keys(err.keyValue) : [];
    const fieldLabel = duplicateFields.length > 0 ? duplicateFields.join(', ') : 'Resource';
    message = `${fieldLabel} already exists`;
  } else if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Validation failed';
    errors = Object.values(err.errors).map((validationErr) => ({
      field: validationErr.path,
      message: validationErr.message,
    }));
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    code = 'INVALID_VALUE';
    message = `Invalid ${err.path}: ${String(err.value)}`;
  } else if (
    err instanceof Error &&
    (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError')
  ) {
    statusCode = 401;
    code = 'UNAUTHORIZED';
    message = 'Not authorized, invalid or expired token';
  } else if (isJsonSyntaxError(err)) {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'Invalid JSON payload';
  } else if (err instanceof Error && 'status' in err && typeof err.status === 'number' &&
    Number.isInteger(err.status) && err.status >= 400 && err.status < 500) {
    statusCode = err.status;
    code = 'INVALID_REQUEST';
    message = 'Invalid request';
  }

  if (statusCode >= 500) {
    console.error(err);
  }

  res.status(statusCode).json({ error: { code, message, details: errors } });
};
