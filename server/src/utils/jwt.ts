import crypto from 'node:crypto';
import type { CookieOptions, Response } from 'express';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';

export interface TokenPayload {
  userId: string;
}

export const REFRESH_COOKIE_NAME = 'refreshToken';
const REFRESH_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const isProd = env.NODE_ENV === 'production';

const refreshCookieBaseOptions: CookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? 'none' : 'lax',
  path: '/api/auth',
};

const verifyWithSecret = (token: string, secret: string): TokenPayload => {
  const decoded = jwt.verify(token, secret);

  if (
    typeof decoded !== 'object' ||
    decoded === null ||
    typeof decoded.userId !== 'string'
  ) {
    throw new jwt.JsonWebTokenError('Invalid token payload');
  }

  return {
    userId: decoded.userId,
  };
};

export const signAccessToken = (userId: string): string => {
  const options: SignOptions = {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions['expiresIn'],
  };

  return jwt.sign({ userId }, env.JWT_SECRET, options);
};

export const signRefreshToken = (userId: string): string => {
  const options: SignOptions = {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as SignOptions['expiresIn'],
    jwtid: crypto.randomUUID(),
  };

  return jwt.sign({ userId }, env.JWT_REFRESH_SECRET, options);
};

export const verifyAccessToken = (token: string): TokenPayload => {
  return verifyWithSecret(token, env.JWT_SECRET);
};

export const verifyRefreshToken = (token: string): TokenPayload => {
  return verifyWithSecret(token, env.JWT_REFRESH_SECRET);
};

export const hashToken = (token: string): string => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

export const setRefreshCookie = (res: Response, token: string): void => {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    ...refreshCookieBaseOptions,
    maxAge: REFRESH_COOKIE_MAX_AGE_MS,
  });
};

export const clearRefreshCookie = (res: Response): void => {
  res.clearCookie(REFRESH_COOKIE_NAME, refreshCookieBaseOptions);
};
