import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MAX_IMAGE_BYTES,
  parseNonNegativeNumber,
  sanitizeText,
  validateProductImage,
} from '../src/lib/validators.ts';

function fakeFile(name: string, type: string, size: number): File {
  return { name, type, size } as unknown as File;
}

test('validateProductImage accepts valid JPG/PNG/WebP within 5 MB', () => {
  assert.equal(validateProductImage(fakeFile('cake.jpg', 'image/jpeg', 500_000)), null);
  assert.equal(validateProductImage(fakeFile('kurta.png', 'image/png', 1_200_000)), null);
  assert.equal(validateProductImage(fakeFile('chai.webp', 'image/webp', MAX_IMAGE_BYTES)), null);
});

test('validateProductImage rejects unsupported MIME types and oversized files', () => {
  const pdfErr = validateProductImage(fakeFile('menu.pdf', 'application/pdf', 10_000));
  assert.ok(pdfErr && pdfErr.includes('Unsupported image format'));

  const bigErr = validateProductImage(fakeFile('huge.jpg', 'image/jpeg', MAX_IMAGE_BYTES + 1));
  assert.ok(bigErr && bigErr.includes('5 MB limit'));
});

test('sanitizeText strips control chars and parseNonNegativeNumber rejects negatives/NaN', () => {
  assert.equal(sanitizeText('  Hello\u0000\nWorld  '), 'Hello World');
  assert.equal(parseNonNegativeNumber(-50, 0), 0);
  assert.equal(parseNonNegativeNumber('abc', 10), 10);
  assert.equal(parseNonNegativeNumber('450', 0), 450);
});
