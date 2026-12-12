import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import CameraVideoInput from '../CameraVideoInput';
const take = { file: new File(['video'], 'camera.webm', { type: 'video/webm' }), durationSeconds: 6, url: 'blob:camera' };
vi.mock('@/lib/media/use-camera-recording', () => ({ useCameraRecording: () => ({ phase: 'review', stream: null, take, elapsed: 6, error: '', maxSeconds: 120, reset: vi.fn() }) }));
afterEach(cleanup);
it('does not upload until explicitly confirmed; prevents duplicate upload', async () => {
  let finish!: () => void; const upload = vi.fn(() => new Promise<void>(r => { finish = r; }));
  render(<CameraVideoInput onConfirm={upload} onCancel={() => {}} />);
  expect(upload).not.toHaveBeenCalled(); fireEvent.click(screen.getByText('Use this recording')); fireEvent.click(screen.getByText('Uploading…'));
  expect(upload).toHaveBeenCalledTimes(1); expect(upload).toHaveBeenCalledWith(take); finish();
  await waitFor(() => expect(screen.getByText('Use this recording')).toBeTruthy());
});
it('retains the preview and supports retry after a failed upload', async () => {
  const upload = vi.fn().mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce(undefined);
  render(<CameraVideoInput onConfirm={upload} onCancel={() => {}} />);
  fireEvent.click(screen.getByText('Use this recording')); await screen.findByRole('alert');
  expect(screen.getByLabelText('Review recording').getAttribute('src')).toBe('blob:camera');
  fireEvent.click(screen.getByText('Retry upload')); await waitFor(() => expect(upload).toHaveBeenCalledTimes(2));
  expect(upload.mock.calls[1][0]).toBe(take);
});

it('uses a viewport recording dialog on mobile and restores scroll on exit', async () => {
 vi.stubGlobal('matchMedia', vi.fn(() => ({matches:true,addEventListener:vi.fn(),removeEventListener:vi.fn()})));
 const {unmount}=render(<CameraVideoInput onConfirm={vi.fn()} onCancel={vi.fn()}/>);
 const dialog=await screen.findByRole('dialog',{name:'Camera recording'});
 expect(dialog.parentElement).toBe(document.body); expect(dialog.className).toContain('h-dvh');
 expect(screen.getByLabelText('Review recording').className).toContain('object-contain');
 expect(document.body.style.overflow).toBe('hidden'); unmount(); expect(document.body.style.overflow).not.toBe('hidden'); vi.unstubAllGlobals();
});
it('records only a bounded error category and retains the take on API rejection', async () => {
 const track=vi.fn(); render(<CameraVideoInput onConfirm={vi.fn().mockRejectedValue(new Error('API Error 413: private server details'))} onCancel={vi.fn()} onEvent={track}/>);
 fireEvent.click(screen.getByText('Use this recording')); await screen.findByRole('alert');
 expect(track).toHaveBeenCalledWith('upload-error:too-large'); expect(track).toHaveBeenCalledWith('format:webm');
 expect(screen.getByRole('alert').textContent).not.toContain('private'); expect(screen.getByLabelText('Review recording')).toBeTruthy();
});
