import { createUploadPolicy } from '@3yearsz/media';

const formats = {
  mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  extensions: ['.jpg', '.jpeg', '.png', '.webp', '.gif'],
};
export const avatarUpload = createUploadPolicy({ ...formats, maxBytes: 2 * 1024 * 1024 });
export const communityUpload = createUploadPolicy({ ...formats, maxBytes: 5 * 1024 * 1024 });
