// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import InlineContactCapture from '../InlineContactCapture';
import BulkDesignCallout from '../BulkDesignCallout';
const mocks = vi.hoisted(() => ({ trackAction: vi.fn(), sendMail: vi.fn(), view: vi.fn(() => ({ current: null })) }));
vi.mock('@/services/useTracking', () => ({ useTracking: () => ({ trackAction: mocks.trackAction }), useViewTracking: mocks.view }));
vi.mock('@/services/contact', () => ({ contactService: { sendMail: mocks.sendMail } }));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/i18n/navigation', () => ({ Link: ({ children }: any) => <a>{children}</a> }));
vi.mock('../ContactRoleSelect', () => ({ default: () => null }));
const source = 'bulk-cta:tool/packaging-mockup';
const trackingId = 'bulk-callout:tool/packaging-mockup';
function form() { return render(<InlineContactCapture source={source} subject="Bulk run" cta="Send" note="Details" trackingId={trackingId} />); }
afterEach(cleanup);
beforeEach(() => { vi.clearAllMocks(); mocks.sendMail.mockResolvedValue({}); });
describe('bulk inquiry funnel', () => {
  it('registers visibility with the existing view hook and keeps snippet exclusion', () => {
    const {container} = render(<BulkDesignCallout source="tools-index" />);
    expect(mocks.view).toHaveBeenCalledWith('bulk-callout:tools-index:view', 'menu_link');
    expect(container.querySelector('section[data-nosnippet]')).not.toBeNull();
  });
  it('tracks one start on actual form focus, not on rendering', () => {
    form(); expect(mocks.trackAction).not.toHaveBeenCalled();
    fireEvent.focus(screen.getByRole('textbox', { name: 'Details' }));
    fireEvent.focus(screen.getByRole('textbox', { name: 'form.emailPlaceholder' }));
    expect(mocks.trackAction).toHaveBeenCalledTimes(1);
    expect(mocks.trackAction).toHaveBeenCalledWith({contentId: `${trackingId}:start`, contentType: 'menu_link'}, 'click');
  });
  it('preserves attribution and only logs success after the API succeeds', async () => {
    const {container} = form();
    fireEvent.change(screen.getByRole('textbox', {name: 'form.emailPlaceholder'}), {target: {value: 'buyer@example.com'}});
    fireEvent.submit(container.querySelector('form')!);
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('form.success'));
    expect(mocks.sendMail).toHaveBeenCalledWith(expect.objectContaining({source, email: 'buyer@example.com'}));
    expect(mocks.trackAction.mock.calls.map(c => c[0].contentId)).toEqual([trackingId, `contact:submit:${source}`]);
  });
  it('records failure without reporting a successful lead', async () => {
    mocks.sendMail.mockRejectedValue(new Error('offline'));
    const {container} = form(); fireEvent.submit(container.querySelector('form')!);
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('form.error'));
    expect(mocks.trackAction.mock.calls.map(c => c[0].contentId)).toEqual([trackingId, `${trackingId}:error`]);
  });
});
