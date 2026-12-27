// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useResources } from './hooks/use-resources';
import { SubmitResourceModal } from './submit-resource-modal';

const env = vi.hoisted(() => ({
  params: new URLSearchParams('submit=1'),
  router: { replace: vi.fn(), push: vi.fn() },
  post: vi.fn(),
}));
// Load just the two real primitives, without the unrelated monitoring entry points.
vi.mock('@/components', async () => ({
  Button: (await import('@/components/primitives/button')).Button,
  ArkDivider: (await import('@/components/primitives/title')).ArkDivider,
}));
vi.mock('next/navigation', () => ({ useSearchParams: () => env.params, useRouter: () => env.router }));
vi.mock('@/shared/hooks/use-auth', () => ({ useAuth: () => ({ isLoggedIn: true }) }));
vi.mock('@/shared/hooks/use-api-request', () => ({
  apiRequest: (url: string, options?: RequestInit) => options?.method === 'POST'
    ? env.post(url, options.body)
    : Promise.resolve({ ok: true, data: { resources: [], total: 0 } }),
}));

function Harness() {
  const state = useResources();
  return <SubmitResourceModal {...state} />;
}

beforeEach(() => {
  env.post.mockReset();
  env.router.replace.mockReset();
});
afterEach(cleanup);

async function fileMode() {
  render(<Harness />);
  fireEvent.click(await screen.findByRole('button', { name: 'fileMode' }));
}

function choose(name: string) {
  const input = screen.getByLabelText('uploadBtn') as HTMLInputElement;
  expect(input.accept).toContain('.docx');
  expect(input.accept).not.toContain('.jpg');
  fireEvent.change(input, { target: { files: [new File(['data'], name)] } });
}

it('selection, removal and dismissal never create a resource', async () => {
  await fileMode();
  choose('image.jpg');
  expect(screen.getByRole('alert').textContent).toBe('invalidFile');
  choose('lecture.pdf');
  fireEvent.click(screen.getByText('remove'));
  choose('lecture.pdf');
  fireEvent.click(screen.getByRole('button', { name: 'close' }));
  expect(env.router.replace).toHaveBeenCalledOnce();
  expect(env.post).not.toHaveBeenCalled();
});

it('one file submit sends exactly one multipart request even on repeated submit', async () => {
  await fileMode();
  choose('lecture.PDF');
  fireEvent.change(screen.getByPlaceholderText('phTitle'), { target: { value: 'Lecture' } });
  fireEvent.change(screen.getByPlaceholderText('phDesc'), { target: { value: 'Notes' } });
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'book' } });
  let finish!: () => void;
  env.post.mockImplementationOnce(() => new Promise(resolve => {
    finish = () => resolve({ ok: true, data: { id: 4, url: 'uploads/resources/demo.pdf' } });
  }));
  const form = screen.getByText('submitReview').closest('form')!;
  fireEvent.submit(form);
  fireEvent.submit(form);
  expect(env.post).toHaveBeenCalledOnce();
  const [url, body] = env.post.mock.calls[0]!;
  expect(url).toBe('/api/tools/resource/upload');
  expect(body.get('file').name).toBe('lecture.PDF');
  expect(body.get('title')).toBe('Lecture');
  expect(body.get('description')).toBe('Notes');
  expect(body.get('resource_type')).toBe('book');
  expect(body.has('url')).toBe(false);
  finish();
  await screen.findByText('successTitle');
  expect(env.post).toHaveBeenCalledOnce();
});

it('does not report success when the upload response lacks a URL', async () => {
  await fileMode();
  choose('retry.md');
  env.post.mockResolvedValue({ ok: true, data: { error: 'bad response' } });
  fireEvent.click(screen.getByText('submitReview'));
  expect((await screen.findByRole('alert')).textContent).toBe('uploadFailed');
  expect(screen.getByText('retry.md')).toBeTruthy();
});

it('keeps the link draft when switching back and submits JSON only', async () => {
  render(<Harness />);
  const title = await screen.findByPlaceholderText('phTitle');
  fireEvent.change(title, { target: { value: 'Notes' } });
  fireEvent.click(screen.getByText('fileMode'));
  choose('local.md');
  fireEvent.click(screen.getByText('linkMode'));
  fireEvent.change(screen.getByPlaceholderText('https://...'), { target: { value: 'https://example.org/' } });
  env.post.mockResolvedValue({ ok: true });
  fireEvent.click(screen.getByText('submitReview'));
  await waitFor(() => expect(env.post).toHaveBeenCalledOnce());
  expect(env.post).toHaveBeenCalledWith('/api/tools/resource', expect.objectContaining({
    title: 'Notes', url: 'https://example.org/', resourceType: 'article',
  }));
});
