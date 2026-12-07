const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BASE64_LENGTH = 7_500_000; // ~5.5 MB base64 ceiling for 5 MB binary image

export function sanitizeStr(value: unknown, maxLength = 1000): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

export function sanitizePositiveNumber(value: unknown, fallback = 0): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num) || num < 0) return fallback;
  return num;
}

export function validateInlineImage(
  base64Data: unknown,
  mimeType: unknown
): { data: string; mimeType: string } {
  if (typeof mimeType !== 'string' || !ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
    throw new Error('Unsupported image MIME type. Use image/jpeg, image/png, or image/webp.');
  }
  if (typeof base64Data !== 'string' || base64Data.length < 32) {
    throw new Error('Missing or invalid image data.');
  }
  const cleaned = base64Data.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
  if (cleaned.length > MAX_BASE64_LENGTH || !/^[A-Za-z0-9+/=]+$/.test(cleaned)) {
    throw new Error('Image payload is invalid or exceeds the 5 MB limit.');
  }
  return { data: cleaned, mimeType };
}
