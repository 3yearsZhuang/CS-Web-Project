// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { MarkdownEditor } from './community-markdown-editor';

vi.mock('./community-markdown-editor-base', () => ({ MarkdownEditorBase: () => null }));
afterEach(() => { vi.unstubAllGlobals(); });

it.each([
  ['photo.txt', 1, 'editorInvalidImage'],
  ['photo.png', 5 * 1024 * 1024 + 1, 'editorImageTooLarge'],
] as const)('社区图片预检拦截 %s，不上传也不改正文', (name, bytes, error) => {
  const request = vi.fn();
  vi.stubGlobal('fetch', request);
  const onChange = vi.fn();
  const { container } = render(<MarkdownEditor value="保留" onChange={onChange} />);
  const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;
  expect(input.accept).toContain('image/png');
  const file = new File([new Uint8Array(bytes)], name, { type: 'image/png' });
  fireEvent.change(input, { target: { files: [file] } });
  expect(screen.getByText(error)).toBeTruthy();
  expect(request).not.toHaveBeenCalled();
  expect(onChange).not.toHaveBeenCalled();
});
