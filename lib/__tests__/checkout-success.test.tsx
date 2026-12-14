import { createHash, webcrypto } from "node:crypto";
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import Page from '@/app/[locale]/(public)/topup/success/page';
const mocks = vi.hoisted(() => ({wait:vi.fn(),resume:vi.fn(),replace:vi.fn(),track:vi.fn(),router:{replace:vi.fn(),push:vi.fn()}}));
vi.mock('@/i18n/navigation',()=>({useRouter:()=>mocks.router}));
vi.mock('next/navigation',()=>({useRouter:()=>mocks.router}));
vi.mock('next-intl',()=>({useLocale:()=> 'en',useTranslations:()=> (key:string)=>key}));
vi.mock('@/services/useTracking',()=>({useTracking:()=>({track:mocks.track})}));
vi.mock('@/services/auth',()=>({authService:{getProfile:vi.fn().mockResolvedValue({non_expiring_credits:20})}}));
vi.mock('@/services/checkoutRecovery',()=>({waitForCheckout:mocks.wait,resumeFulfilledCheckout:mocks.resume}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});
it('rechecks the same checkout after confirmation times out and resumes only when fulfilled',async()=>{
  window.history.replaceState(null,'','/topup/success?session_id=cs-delayed');
  mocks.wait.mockResolvedValueOnce(null).mockResolvedValueOnce({fulfilled:true,project_id:'saved',resume_after_payment:true});
  mocks.resume.mockResolvedValue('saved');
  render(<Page/>);
  await screen.findByText('Check payment status again');
  expect(mocks.resume).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('Check payment status again'));
  await waitFor(()=>expect(mocks.router.replace).toHaveBeenCalledWith('/magic/saved'));
  expect(mocks.wait.mock.calls.map(c=>c[0])).toEqual(['cs-delayed','cs-delayed']);
  expect(mocks.resume).toHaveBeenCalledExactlyOnceWith('cs-delayed',{fulfilled:true,project_id:'saved',resume_after_payment:true});
});
it('does not offer another check while confirmation is in flight',async()=>{
  let resolve!:(v:any)=>void;
  mocks.wait.mockResolvedValueOnce(null).mockImplementationOnce(()=>new Promise(r=>{resolve=r;}));
  render(<Page/>); await screen.findByText('Check payment status again');
  fireEvent.click(screen.getByText('Check payment status again'));
  await waitFor(()=>expect(mocks.wait).toHaveBeenCalledTimes(2));
  expect(screen.queryByText('Check payment status again')).toBeNull();
  await act(async()=>resolve(null));
  expect(screen.getByText('Check payment status again')).toBeTruthy();
});

it("reports a GA4 purchase only after confirmed fulfillment, using a stable opaque transaction ID", async () => {
  const sessionId = "cs-test-purchase";
  const gtag = vi.fn();
  vi.stubGlobal("gtag", gtag);
  vi.stubGlobal("crypto", webcrypto);
  window.history.replaceState(null, "", `/topup/success?session_id=${sessionId}`);
  mocks.wait.mockResolvedValueOnce(null).mockResolvedValueOnce({
    fulfilled: true,
    resume_after_payment: false,
  });
  mocks.resume.mockResolvedValue(null);

  render(<Page />);
  await screen.findByText("Check payment status again");
  expect(gtag).not.toHaveBeenCalled();

  fireEvent.click(screen.getByText("Check payment status again"));
  await waitFor(() => expect(gtag).toHaveBeenCalledExactlyOnceWith("event", "purchase", {
    transaction_id: createHash("sha256").update(sessionId).digest("hex"),
    page_location: window.location.origin + "/topup/success",
    items: [{ item_id: "curify_credits", item_name: "Curify credits", quantity: 1 }],
  }));
});
