/**
 * Resolves the JWT signing secret from environment configuration.
 */
export function getJwtSecret(): string {
  return process.env.JWT_SECRET || 'dev-fallback-secret';
}
