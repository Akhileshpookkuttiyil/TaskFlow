import type { Request, Response } from 'express';
import { type IUser, User } from '../models/User';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import { signToken } from '../utils/jwt';
import type { LoginInput, RegisterInput } from '../validators/auth.validator';

const formatUser = (user: IUser) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

export const register = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { name, email, password } = req.body as RegisterInput;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError(409, 'DUPLICATE_RESOURCE', 'An account with this email already exists');
  }

  const user = await User.create({ name, email, password });
  const token = signToken({ userId: user._id.toString() });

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

  const token = signToken({ userId: user._id.toString() });

  res.status(200).json({
    success: true,
    data: {
      user: formatUser(user),
      token,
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

export const logout = asyncHandler(async (_req: Request, res: Response): Promise<void> => {
  res.status(200).json({
    success: true,
    data: {
      message: 'Logged out successfully',
    },
  });
});
