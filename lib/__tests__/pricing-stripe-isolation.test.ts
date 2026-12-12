// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

const mocks = vi.hoisted(() => ({
  imported: vi.fn(), loadStripe: vi.fn(), subscribe: vi.fn(),
  stripe: { redirectToCheckout: vi.fn() },
}));
vi.mock('@stripe/stripe-js/pure', () => {
  mocks.imported();
  return { loadStripe: mocks.loadStripe };
});
vi.mock('@/services/subscription', () => ({ subscribeService: { subscribeToPlan: mocks.subscribe } }));
vi.mock('jotai', () => ({ useAtomValue: () => ({ plan_name: 'FREE' }), useSetAtom: () => vi.fn() }));
vi.mock('@/app/atoms/atoms', () => ({ drawerAtom: 'drawer', userAtom: 'user' }));
vi.mock('next-intl', () => ({ useTranslations: (namespace: string) => {
  const t = (key: string) => namespace === 'topUpModal' ? 'Payment could not start. Please try again.' : key;
  t.raw = () => [];
  return t;
} }));
vi.mock('@/i18n/navigation', () => ({ Link: ({ children, href }: {children: React.ReactNode; href: string}) => React.createElement('a', {href}, children) }));

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  mocks.subscribe.mockResolvedValue({ session_id: 'cs_test_no_charge' });
  mocks.stripe.redirectToCheckout.mockResolvedValue({});
});
afterEach(cleanup);

describe('pricing payment isolation', () => {
  it('renders without loading Stripe; contains a failed checkout and permits a retry', async () => {
    const { default: PricingClient } = await import('@/app/[locale]/(public)/pricing/PricingClient');
    render(React.createElement(PricingClient));
    expect(screen.getByRole('heading', {level: 1}).textContent).toBe('header.title');
    expect(mocks.imported).not.toHaveBeenCalled();
    expect(mocks.loadStripe).not.toHaveBeenCalled();

    mocks.loadStripe.mockRejectedValueOnce(new Error('Failed to load Stripe.js')).mockResolvedValueOnce(mocks.stripe);
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      fireEvent.click(screen.getByRole('button', {name: /buttons.subscribePlan/}));
      await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Payment could not start. Please try again.'));
      expect(screen.getByRole('heading', {level: 1}).textContent).toBe('header.title');
      expect(mocks.stripe.redirectToCheckout).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole('button', {name: /buttons.subscribePlan/}));
      await waitFor(() => expect(mocks.stripe.redirectToCheckout).toHaveBeenCalledWith({sessionId: 'cs_test_no_charge'}));
      expect(screen.queryByRole('alert')).toBeNull();
      expect(mocks.loadStripe).toHaveBeenCalledTimes(2);
    } finally { log.mockRestore(); }
  });
});
