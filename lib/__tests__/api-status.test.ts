import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient, ApiError } from '@/services/api';
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
describe('upstream status preservation', () => {
  it.each([404, 429, 503])('preserves HTTP %i for safe route regeneration decisions', async status => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('upstream failure', {status})));
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const result = apiClient.request('/test').catch(error => error);
    const error = await result;
    expect(error).toBeInstanceOf(ApiError);
    if (!(error instanceof ApiError)) throw error;
    expect(error.status).toBe(status);
    expect(error.message).toBe(`API Error ${status}: upstream failure`);
  });
});
