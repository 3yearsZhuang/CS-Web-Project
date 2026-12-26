import { expect, it } from 'vitest';
import { checkResourceFile, resourceUpload } from '@/modules/tools/ui/resource-upload';

it('uses the resource endpoint extensions and the inclusive 50 MiB limit', () => {
  const limit = 50 * 1024 * 1024;
  const check = (name: string, size = 1) => checkResourceFile({ name, size, type: '' });
  const extensions = ['.pdf', '.doc', '.docx', '.ppt', '.pptx', '.zip', '.md'];
  expect(resourceUpload.accept.split(',')).toEqual(extensions);
  for (const ext of extensions) expect(check('Week1' + ext.toUpperCase(), limit)).toBeNull();
  expect(check('a.md', 0)).toBe('empty');
  expect(check('a.pdf', limit + 1)).toBe('too_large');
  expect(check('photo.jpg')).toBe('extension');
  expect(check('notes 1.zip')).toBe('filename');
  expect(check('a'.repeat(197) + '.pdf')).toBe('filename');
});
