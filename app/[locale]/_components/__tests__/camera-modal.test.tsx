import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Provider, createStore } from 'jotai';
import { modalAtom, createJobContextAtom, userAtom } from '@/app/atoms/atoms';
import CreateNewModal from '../../(static)/tools/CreateNewModal';
const mocks = vi.hoisted(() => ({ upload: vi.fn(), create: vi.fn(), estimate: vi.fn(), track: vi.fn() }));
vi.mock('next-intl', () => ({ useLocale: () => 'en' }));
vi.mock('@/i18n/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@/services/video', () => ({ videoService: { uploadVideo: mocks.upload } }));
vi.mock('@/services/projects', () => ({ projectService: { createProject: mocks.create, estimateFee: mocks.estimate } }));
vi.mock('@/services/auth', () => ({ authService: {} }));
vi.mock('@/services/useTracking', () => ({ useTracking: () => ({ trackAction: mocks.track }) }));
vi.mock('@/services/taskTracking', () => ({ trackTaskStage: vi.fn(), rememberTaskProject: vi.fn() }));
vi.mock('../Upload', () => ({ default: () => <div>File upload</div> }));
vi.mock('../Modal', () => ({ default: ({ open, children }: any) => open ? <div>{children}</div> : null }));
vi.mock('../Icon', () => ({ default: () => null }));
vi.mock('../CameraVideoInput', () => ({ default: ({ onConfirm, onCancel, audio, maxSeconds }: any) => <div>Capture {String(audio)} {maxSeconds}<button onClick={() => void onConfirm({ file: new File(['webm'], 'camera-recording.webm', { type: 'video/webm' }), durationSeconds: 119.5 })}>Confirm take</button><button onClick={onCancel}>Cancel capture</button></div> }));
beforeEach(() => { mocks.upload.mockReset(); mocks.create.mockReset(); URL.createObjectURL = vi.fn(() => 'blob:recorded'); URL.revokeObjectURL = vi.fn(); });
afterEach(cleanup);
function setup(job: 'asl_translation' | 'subtitle_only' = 'asl_translation') {
  const store = createStore(); store.set(modalAtom, 'add'); store.set(userAtom, { user_id: 999, non_expiring_credits: 100 } as any);
  store.set(createJobContextAtom, { toolId: job, slug: job, job_type: job });
  render(<Provider store={store}><CreateNewModal /></Provider>); return store;
}
it('uploads the confirmed actual MIME then opens existing settings, without creating a paid project', async () => {
  mocks.upload.mockResolvedValue({ video_id: 'test-video', blob_url: 'https://test.invalid/video.mp4' });
  const store = setup(); fireEvent.click(screen.getByText('Record an ASL video · up to 2 minutes'));
  expect(screen.getByText('Capture false 120')).toBeTruthy(); expect(mocks.upload).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('Confirm take')); await waitFor(() => expect(store.get(modalAtom)).toBe('setting'));
  expect(mocks.upload.mock.calls[0][0].type).toBe('video/webm'); expect(mocks.create).not.toHaveBeenCalled();
  expect(screen.getByText('16')).toBeTruthy();
});
it('does not reopen settings after a late upload finishes on a closed modal', async () => {
  let resolve!: (v: any) => void; mocks.upload.mockReturnValue(new Promise(r => { resolve = r; }));
  const store = setup(); fireEvent.click(screen.getByText('Record an ASL video · up to 2 minutes')); fireEvent.click(screen.getByText('Confirm take'));
  act(() => store.set(modalAtom, null)); await act(async () => resolve({ video_id: 'late', blob_url: 'https://test.invalid/late' }));
  expect(store.get(modalAtom)).toBeNull(); expect(mocks.create).not.toHaveBeenCalled();
});
it('does not introduce a camera button to other translation tools', () => {
  setup('subtitle_only'); expect(screen.queryByText('Record an ASL video · up to 2 minutes')).toBeNull(); expect(screen.getByText('File upload')).toBeTruthy();
});

it('defaults to English and None, updates the quote, and submits an explicit stock voice', async () => {
  mocks.upload.mockResolvedValue({video_id:'v',blob_url:'https://test.invalid/v.mp4'});
  mocks.estimate.mockResolvedValue(20);mocks.create.mockResolvedValue({project_id:'p'});
  const store=setup();fireEvent.click(screen.getByText('Record an ASL video · up to 2 minutes'));
  fireEvent.click(screen.getByText('Confirm take'));await waitFor(()=>expect(store.get(modalAtom)).toBe('setting'));
  expect(screen.getByText('English')).toBeTruthy();expect(screen.getByText('16')).toBeTruthy();
  fireEvent.click(screen.getByText('Female'));expect(screen.getByText('20')).toBeTruthy();
  fireEvent.click(screen.getByText('Male'));expect(screen.getByText('20')).toBeTruthy();
  fireEvent.click(screen.getByText('None'));expect(screen.getByText('16')).toBeTruthy();
  fireEvent.click(screen.getByText('Female'));fireEvent.click(screen.getByText('Translate Signing'));
  await waitFor(()=>expect(mocks.create).toHaveBeenCalledTimes(1));
  expect(mocks.create.mock.calls[0][0].job_settings).toMatchObject({target_language:'en',asl_voiceover:'female'});
  expect(mocks.estimate).toHaveBeenCalledWith(119.5,expect.objectContaining({asl_voiceover:'female'}));
});
it('does not submit a voiced task if the backend quote differs', async () => {
  mocks.upload.mockResolvedValue({video_id:'v',blob_url:'https://test.invalid/v.mp4'});mocks.estimate.mockResolvedValue(16);
  const store=setup();fireEvent.click(screen.getByText('Record an ASL video · up to 2 minutes'));
  fireEvent.click(screen.getByText('Confirm take'));await waitFor(()=>expect(store.get(modalAtom)).toBe('setting'));
  fireEvent.click(screen.getByText('Male'));fireEvent.click(screen.getByText('Translate Signing'));
  await waitFor(()=>expect(mocks.estimate).toHaveBeenCalled());expect(mocks.create).not.toHaveBeenCalled();
});
