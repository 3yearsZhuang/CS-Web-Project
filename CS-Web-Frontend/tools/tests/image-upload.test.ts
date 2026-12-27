import { expect, it } from 'vitest';
import { avatarUpload, communityUpload } from '@/shared/utils/image-upload';

it('头像和社区分别在 2 MiB、5 MiB 时允许上传，超过一个字节时拒绝', () => {
  const file = { name: '图.JPEG', type: 'image/jpeg' };
  for (const [policy, size] of [[avatarUpload, 2097152], [communityUpload, 5242880]] as const) {
    expect(policy.check({ ...file, size })).toBeNull();
    expect(policy.check({ ...file, size: size + 1 })).toBe('too_large');
    expect(policy.check({ ...file, size, name: 'a.jpg.txt' })).toBe('extension');
    expect(policy.check({ ...file, size, type: 'image/svg+xml' })).toBe('type');
    expect(policy.check({ ...file, size: 0 })).toBe('empty');
  }
});
