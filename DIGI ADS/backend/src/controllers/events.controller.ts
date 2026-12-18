import type { RequestHandler } from 'express';
import { recordClickEvent, recordViewEvent } from '../services/events.service.js';
import { clickEventSchema, viewEventSchema } from '../validators/events.validator.js';

export const recordView: RequestHandler = async (req, res, next) => {
  const parsed = viewEventSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid view event.' });
    return;
  }

  try {
    const recorded = await recordViewEvent(parsed.data.entityType, parsed.data.entityId);
    if (!recorded) {
      res.status(404).json({ error: 'Published content was not found.' });
      return;
    }
    res.status(202).json({ recorded: true });
  } catch (error: unknown) {
    next(error);
  }
};

export const recordClick: RequestHandler = async (req, res, next) => {
  const parsed = clickEventSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid click event.' });
    return;
  }

  try {
    const recorded = await recordClickEvent(parsed.data.entityType, parsed.data.entityId);
    if (!recorded) {
      res.status(404).json({ error: 'Published content or its external URL was not found.' });
      return;
    }
    res.status(202).json({ recorded: true });
  } catch (error: unknown) {
    next(error);
  }
};
