// @vitest-environment jsdom
import React from "react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import SignDrawer from "@/app/[locale]/_componentForPage/drawer/SignDrawer";
import { authService } from "@/services/auth";
import { trackAuthSuccess } from "@/services/funnelEvents";

vi.mock("@/services/auth", () => ({ authService: { sendOtp: vi.fn(), verifyOtp: vi.fn() } }));
vi.mock("@/services/funnelEvents", () => ({ trackAuthSuccess: vi.fn(), trackAuthStart: vi.fn() }));
vi.mock("@/lib/copyGating", () => ({ resetAnonymousCopyCount: vi.fn() }));
vi.mock("@/app/[locale]/_components/button/GoogleLoginButton", () => ({ default: () => null }));
vi.mock("next/navigation", () => ({ useParams: () => ({ locale: "en" }) }));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("next/image", () => ({ default: () => null }));
vi.mock("next/link", () => ({ default: () => null }));
vi.mock("@/app/atoms/atoms", async () => {
  const { atom } = await import("jotai");
  return { drawerAtom: atom("signin"), authLoadingAtom: atom(false), userAtom: atom(null) };
});

function setup() {
  vi.stubGlobal("React", React);
  const user = userEvent.setup();
  render(React.createElement(SignDrawer));
  return { user, email: screen.getByRole("textbox"), submit: screen.getByRole("button", {name:"continueWithEmail"}) as HTMLButtonElement };
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
  localStorage.clear();
});

it("updates validity without blur and sends on the first click", async () => {
  const { user, email, submit } = setup();
  await user.type(email,"a@example.org");
  expect(document.activeElement).toBe(email);
  expect(submit.disabled).toBe(false);
  await user.keyboard("{Backspace}{Backspace}{Backspace}{Enter}");
  expect(submit.disabled).toBe(true);
  expect(authService.sendOtp).not.toHaveBeenCalled();
  await user.keyboard("org");
  await user.click(submit);
  expect(authService.sendOtp).toHaveBeenCalledTimes(1);
  expect(authService.sendOtp).toHaveBeenCalledWith("a@example.org");
});

it("sends with Enter, retries after a failure and verifies a pasted OTP once", async () => {
  vi.mocked(authService.sendOtp).mockRejectedValueOnce(new Error("unavailable"));
  const now = new Date().toISOString();
  const account = {
    user_id: "42", email: "a@example.org", projects: [],
    non_expiring_credits: 0, expiring_credits: 0, subtitle_minutes_used: 0,
    current_cycle_start: now, current_cycle_end: now, created_at: now, updated_at: now,
  };
  vi.mocked(authService.verifyOtp).mockResolvedValue({success:true,message:"ok",data:{user:account,token_type:"bearer",access_token:"a",refresh_token:"r"}});
  const {user,email} = setup();
  await user.type(email,"a@example.org{Enter}");
  expect((await screen.findByRole("alert")).textContent).toBe("sendOtpFailed");
  await user.keyboard("{Enter}");
  expect(authService.sendOtp).toHaveBeenCalledTimes(2);
  await screen.findByText("verifyCode");
  await user.paste("123456");
  await waitFor(()=>expect(trackAuthSuccess).toHaveBeenCalledWith("email_otp",account));
  expect(authService.verifyOtp).toHaveBeenCalledTimes(1);
  expect(authService.verifyOtp).toHaveBeenCalledWith("a@example.org","123456");
});
