import type { AdminIdentity } from './auth.js';

declare global {
  namespace Express {
    interface Request {
      adminUser?: AdminIdentity;
    }
  }
}

export {};
