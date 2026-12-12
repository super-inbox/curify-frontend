import { beforeEach, describe, expect, it, vi } from 'vitest';

const sdk = vi.hoisted(() => ({ imported: vi.fn(), loadStripe: vi.fn() }));
vi.mock('@stripe/stripe-js/pure', () => {
  sdk.imported();
  return { loadStripe: sdk.loadStripe };
});

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  vi.stubEnv('NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY', 'pk_test_checkout');
});

describe('on-demand Stripe loading', () => {
  it('does not import or initialize the SDK when the service is imported', async () => {
    await import('@/services/stripe');
    expect(sdk.imported).not.toHaveBeenCalled();
    expect(sdk.loadStripe).not.toHaveBeenCalled();
  });

  it('shares one pending load between concurrent checkout actions', async () => {
    const stripe = { redirectToCheckout: vi.fn() };
    let resolve!: (value: typeof stripe) => void;
    sdk.loadStripe.mockImplementationOnce(() => new Promise(r => { resolve = r; }));
    const { getStripe } = await import('@/services/stripe');
    const first = getStripe();
    const second = getStripe();
    expect(first).toBe(second);
    await vi.waitFor(() => expect(sdk.loadStripe).toHaveBeenCalledOnce());
    resolve(stripe);
    expect(await first).toBe(stripe);
    expect(sdk.loadStripe).toHaveBeenCalledWith('pk_test_checkout');
    expect(await getStripe()).toBe(stripe);
    expect(sdk.loadStripe).toHaveBeenCalledOnce();
  });

  it('propagates a script failure to the awaiting handler and retries on the next action', async () => {
    const failure = new Error('Failed to load Stripe.js');
    const stripe = { redirectToCheckout: vi.fn() };
    sdk.loadStripe.mockRejectedValueOnce(failure).mockResolvedValueOnce(stripe);
    const { getStripe } = await import('@/services/stripe');
    await expect(getStripe()).rejects.toBe(failure);
    expect(await getStripe()).toBe(stripe);
    expect(sdk.loadStripe).toHaveBeenCalledTimes(2);
  });

  it('rejects and clears a null result so the next checkout can retry', async () => {
    const stripe = { redirectToCheckout: vi.fn() };
    sdk.loadStripe.mockResolvedValueOnce(null).mockResolvedValueOnce(stripe);
    const { getStripe } = await import('@/services/stripe');
    await expect(getStripe()).rejects.toThrow('Stripe failed to load');
    expect(await getStripe()).toBe(stripe);
  });

  it('catches synchronous SDK initialization failures in the returned promise', async () => {
    sdk.loadStripe.mockImplementationOnce(() => { throw new Error('SDK initialization failed'); });
    const { getStripe } = await import('@/services/stripe');
    await expect(getStripe()).rejects.toThrow('SDK initialization failed');
  });

  it('preserves the checkout session ID and exposes checkout errors to the handler', async () => {
    const error = new Error('Checkout unavailable');
    const redirect = vi.fn().mockResolvedValueOnce({ error }).mockResolvedValueOnce({});
    sdk.loadStripe.mockResolvedValue({ redirectToCheckout: redirect });
    const { redirectToCheckout } = await import('@/services/stripe');
    await expect(redirectToCheckout('cs_test_first')).rejects.toBe(error);
    await expect(redirectToCheckout('cs_test_retry')).resolves.toBeUndefined();
    expect(redirect.mock.calls).toEqual([[{ sessionId: 'cs_test_first' }], [{ sessionId: 'cs_test_retry' }]]);
  });
});
