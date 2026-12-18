import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createStore, Provider } from "jotai";
import TopUpModal from "@/app/[locale]/_componentForPage/TopUpModal";
import { modalAtom, topUpContextAtom } from "@/app/atoms/atoms";
import { apiClient } from "@/services/api";
import { redirectToCheckout } from "@/services/stripe";

vi.mock("@/services/api", () => ({ apiClient: { request: vi.fn() } }));
vi.mock("@/services/stripe", () => ({ redirectToCheckout: vi.fn() }));
vi.mock("@/services/useTracking", () => ({ useTracking: () => ({ trackAction: vi.fn() }) }));
vi.mock("next-intl", () => ({
  useLocale: () => "en",
  useTranslations: () => (key: string, values?: { credits?: number; amount?: string }) =>
    key === "finishASL" ? `Add ${values?.credits} credits · $${values?.amount}` : key,
}));

afterEach(() => { cleanup(); sessionStorage.clear(); });

it("uses the exact shortfall and passes the saved project for automatic recovery", async () => {
  vi.mocked(apiClient.request).mockResolvedValue({ data: { id: "cs-test" } });
  const store = createStore();
  store.set(modalAtom, "topup");
  store.set(topUpContextAtom, {
    projectId: "saved-asl",
    resumeAfterPayment: true,
    jobType: "asl_translation",
    surface: "awaiting-credits",
    jobLabel: "ASL",
    required: 32,
    available: 25,
  });
  render(<Provider store={store}><TopUpModal /></Provider>);
  expect(apiClient.request).not.toHaveBeenCalled();
  expect(screen.queryByText("buysImages")).toBeNull();
  const primary = screen.getByRole("button", { name: "Add 7 credits · $0.70" });
  fireEvent.click(primary);
  await waitFor(() => expect(redirectToCheckout).toHaveBeenCalledExactlyOnceWith("cs-test"));
  expect(JSON.parse(String(vi.mocked(apiClient.request).mock.calls[0][1]?.body))).toEqual({
    amount: 0.7,
    currency: "usd",
    locale: "en",
    project_id: "saved-asl",
    resume_after_payment: true,
  });
});
