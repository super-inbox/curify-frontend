import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { AslCreditQuote } from "@/app/[locale]/(static)/tools/AslCreditQuote";
import Magic from "@/app/[locale]/(app)/magic/[id]/page";

const { trackAction, router } = vi.hoisted(() => ({ trackAction: vi.fn(), router: {} }));
vi.mock("next/navigation", () => ({ useParams: () => ({ id: "saved" }) }));
vi.mock("@/i18n/navigation", () => ({ useRouter: () => router }));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/services/useTracking", () => ({ useTracking: () => ({ trackAction }) }));
vi.mock("@/app/[locale]/(app)/magic/Loading", () => ({ default: () => null }));
vi.mock("@/services/projects", () => ({ projectService: {
  getProjectStatus: async () => ({ job_type: "asl_translation", project_id: "saved",
    status: "AWAITING_CREDITS", required_credits: 72, available_credits: 25 }),
} }));
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it("shows the minimum payable quote and updates for voice and balance", () => {
  const { rerender } = render(<AslCreditQuote required={72} available={25} zh={false} />);
  expect(screen.getByText(/47 credits short/).textContent).toContain("$4.70");
  rerender(<AslCreditQuote required={100} available={25} zh={true} />);
  expect(screen.getByText(/还差 75/).textContent).toContain("$7.50");
  rerender(<AslCreditQuote required={26} available={25} zh={false} />);
  expect(screen.getByText(/1 credits? short/).textContent).toContain("$0.50");
  rerender(<AslCreditQuote required={24} available={25} zh={false} />);
  expect(screen.queryByText(/top-up/)).toBeNull();
});

it("distinguishes the background response from a visible button and click", async () => {
  const state = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 10, 100, 32));
  render(<Magic />);
  const button = await screen.findByRole("button", { name: "topUp" });
  expect(trackAction).not.toHaveBeenCalled();
  state.mockReturnValue("visible");
  fireEvent(document, new Event("visibilitychange"));
  fireEvent(document, new Event("visibilitychange"));
  await waitFor(() => expect(trackAction).toHaveBeenCalledWith(
    {contentId:"asl-payment:visible:saved", contentType:"page"}, "view"));
  fireEvent.click(button);
  expect(trackAction).toHaveBeenCalledWith({contentId:"asl-payment:click:saved", contentType:"page"}, "click");
  expect(trackAction.mock.calls.filter(([e]) => e.contentId.includes(":visible:"))).toHaveLength(1);
});
