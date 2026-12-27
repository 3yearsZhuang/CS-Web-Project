import { createUploadPolicy } from '@3yearsz/media';

// The resource endpoint accepts documents and archives, unlike avatar uploads.
export const resourceUpload = createUploadPolicy({
  extensions: ['.pdf', '.doc', '.docx', '.ppt', '.pptx', '.zip', '.md'],
  maxBytes: 50 * 1024 * 1024,
});

export function checkResourceFile(file: Pick<File, 'name' | 'size' | 'type'>) {
  const issue = resourceUpload.check(file);
  if (issue) return issue;
  return /^[A-Za-z0-9_.-]{1,200}$/.test(file.name) ? null : 'filename';
}
