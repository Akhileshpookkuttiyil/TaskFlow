import type { NextFunction, Request, Response } from 'express';
import type { ZodType } from 'zod';

export interface ValidationSchemas {
  body?: ZodType;
  params?: ZodType;
  query?: ZodType;
}

const isZodType = (input: ZodType | ValidationSchemas): input is ZodType => {
  return 'safeParse' in input && typeof input.safeParse === 'function';
};

export const validate = (input: ZodType | ValidationSchemas) => {
  const schemas: ValidationSchemas = isZodType(input) ? { body: input } : input;

  return (req: Request, _res: Response, next: NextFunction): void => {
    req.validated = req.validated ?? {};

    if (schemas.body) {
      const result = schemas.body.safeParse(req.body);
      if (!result.success) {
        next(result.error);
        return;
      }
      req.body = result.data;
      req.validated.body = result.data;
    }

    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (!result.success) {
        next(result.error);
        return;
      }
      req.validated.params = result.data;
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (!result.success) {
        next(result.error);
        return;
      }
      req.validated.query = result.data;
    }

    next();
  };
};
