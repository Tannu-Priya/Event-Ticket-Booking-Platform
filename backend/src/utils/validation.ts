import { BadRequestError } from '../errors/AppError';

/**
 * Parses and validates a positive integer route parameter ID.
 */
export function parsePositiveId(rawId: string | string[], label = 'ID'): number {
  const value = Array.isArray(rawId) ? rawId[0] : rawId;
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new BadRequestError(`Invalid ${label}`);
  }
  return id;
}
