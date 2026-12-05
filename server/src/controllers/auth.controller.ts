import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { type IUser, User } from '../models/User';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import {
  clearRefreshCookie,
  hashToken,
  REFRESH_COOKIE_NAME,
  setRefreshCookie,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from '../utils/jwt';
import type { LoginInput, RegisterInput } from '../validators/auth.validator';

const formatUser = (user: IUser) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

const issueAuthTokens = async (res: Response, userId: string): Promise<string> => {
  const accessToken = signAccessToken(userId);
  const refreshToken = signRefreshToken(userId);

  await User.updateOne({ _id: userId }, { refreshTokenHash: hashToken(refreshToken) });
  setRefreshCookie(res, refreshToken);

  return accessToken;
};

export const register = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { name, email, password } = req.body as RegisterInput;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError(409, 'DUPLICATE_RESOURCE', 'An account with this email already exists');
  }

  const user = await User.create({ name, email, password });
  const token = await issueAuthTokens(res, user._id.toString());

  res.status(201).json({
    success: true,
    data: {
      user: formatUser(user),
      token,
    },
  });
});

export const login = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body as LoginInput;

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  const token = await issueAuthTokens(res, user._id.toString());

  res.status(200).json({
    success: true,
    data: {
      user: formatUser(user),
      token,
    },
  });
});

export const refresh = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const refreshToken =
    typeof req.cookies?.[REFRESH_COOKIE_NAME] === 'string'
      ? req.cookies[REFRESH_COOKIE_NAME]
      : '';

  if (!refreshToken) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Refresh token missing');
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch {
    clearRefreshCookie(res);
    throw new ApiError(401, 'UNAUTHORIZED', 'Invalid or expired refresh token');
  }

  if (!mongoose.isValidObjectId(decoded.userId)) {
    clearRefreshCookie(res);
    throw new ApiError(401, 'UNAUTHORIZED', 'Invalid refresh token');
  }

  const user = await User.findById(decoded.userId).select('+refreshTokenHash');
  if (!user || !user.refreshTokenHash || user.refreshTokenHash !== hashToken(refreshToken)) {
    clearRefreshCookie(res);
    throw new ApiError(401, 'UNAUTHORIZED', 'Invalid or revoked refresh token');
  }

  const accessToken = await issueAuthTokens(res, user._id.toString());

  res.status(200).json({
    success: true,
    data: {
      accessToken,
      user: formatUser(user),
    },
  });
});

export const getMe = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  if (!req.user) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Not authorized');
  }

  res.status(200).json({
    success: true,
    data: {
      user: formatUser(req.user),
    },
  });
});

export const logout = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  let userId: string | null = req.user?._id.toString() ?? null;

  if (!userId) {
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      if (token) {
        try {
          userId = verifyAccessToken(token).userId;
        } catch {
          // Access token may already be expired; fall back to refresh cookie.
        }
      }
    }
  }

  if (!userId) {
    const refreshToken =
      typeof req.cookies?.[REFRESH_COOKIE_NAME] === 'string'
        ? req.cookies[REFRESH_COOKIE_NAME]
        : '';
    if (refreshToken) {
      try {
        userId = verifyRefreshToken(refreshToken).userId;
      } catch {
        // Ignore invalid or expired refresh cookie on logout.
      }
    }
  }

  if (userId && mongoose.isValidObjectId(userId)) {
    await User.updateOne({ _id: userId }, { refreshTokenHash: null });
  }

  clearRefreshCookie(res);

  res.status(200).json({
    success: true,
    data: {
      message: 'Logged out successfully',
    },
  });
});
