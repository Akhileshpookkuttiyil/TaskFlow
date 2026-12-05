import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { User } from '../models/User';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import { verifyAccessToken } from '../utils/jwt';

export const protect = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Not authorized, no token provided');
    }

    const token = authHeader.slice(7).trim();

    if (!token) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Not authorized, no token provided');
    }

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch {
      throw new ApiError(401, 'UNAUTHORIZED', 'Not authorized, invalid or expired token');
    }

    if (!mongoose.isValidObjectId(decoded.userId)) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Not authorized, invalid token');
    }

    const user = await User.findById(decoded.userId);

    if (!user) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Not authorized, user no longer exists');
    }

    req.user = user;
    next();
  }
);
