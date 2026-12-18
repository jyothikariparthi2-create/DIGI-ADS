import jwt from 'jsonwebtoken';
import type { RequestHandler } from 'express';
import { env } from '../config/env.js';
import { findAdminById } from '../services/auth.service.js';

export const authenticateAdmin: RequestHandler = async (req, res, next) => {
  const authorization = req.header('authorization');
  const match = authorization?.match(/^Bearer\s+(\S+)$/i);

  if (!match) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  try {
    const payload = jwt.verify(match[1], env.JWT_ACCESS_TOKEN_SECRET);
    if (typeof payload === 'string' || typeof payload.sub !== 'string') {
      res.status(401).json({ error: 'Invalid or expired session.' });
      return;
    }

    const admin = await findAdminById(payload.sub);
    if (!admin) {
      res.status(401).json({ error: 'Invalid or expired session.' });
      return;
    }

    req.adminUser = admin;
    next();
  } catch (error: unknown) {
    if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({ error: 'Invalid or expired session.' });
      return;
    }
    next(error);
  }
};
