import type { RequestHandler } from 'express';
import multer from 'multer';

const parseMultipart = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 2,
    fields: 4,
    fieldSize: 10000,
  },
}).fields([
  { name: 'resume', maxCount: 1 },
  { name: 'paymentScreenshot', maxCount: 1 },
]);

export const parseApplicationFiles: RequestHandler = (req, res, next) => {
  parseMultipart(req, res, (error: unknown) => {
    if (error instanceof multer.MulterError) {
      const tooLarge = error.code === 'LIMIT_FILE_SIZE';
      res.status(tooLarge ? 413 : 400).json({
        error: tooLarge
          ? 'Each application file must be 5 MB or smaller.'
          : 'Upload one resume and one payment screenshot only.',
      });
      return;
    }
    if (error) {
      next(error);
      return;
    }
    next();
  });
};
