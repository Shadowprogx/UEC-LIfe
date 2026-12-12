/**
 * Input sanitization and idempotent submission helpers.
 * Strips control characters and enforces safe max lengths without altering legitimate text.
 */
export function sanitizePlainText(input: string, maxLength = 500): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function sanitizeIdentifier(input: string, maxLength = 32): string {
  return input
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function clampScore(raw: number, min: number, max: number): number {
  if (!Number.isFinite(raw)) return min;
  return Math.max(min, Math.min(max, raw));
}
