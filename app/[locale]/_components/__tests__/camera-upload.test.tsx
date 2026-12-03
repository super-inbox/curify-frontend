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
  fireEvent.click(screen.getByText('Use this recording')); await waitFor(() => expect(upload).toHaveBeenCalledTimes(2));
});
