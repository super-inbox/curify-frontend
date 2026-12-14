import type { Stripe } from "@stripe/stripe-js";

let stripePromise: Promise<Stripe> | undefined;

// Public layouts import this service through the recharge modal. The default
// Stripe entry point injects its script at import time; the pure entry point
// must only be imported and called inside an explicit checkout action.
export const getStripe = (): Promise<Stripe> => {
  if (!stripePromise) {
    stripePromise = import("@stripe/stripe-js/pure")
      .then(({ loadStripe }) => loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!))
      .then((stripe) => {
        if (!stripe) throw new Error("Stripe failed to load");
        return stripe;
      })
      .catch((error: unknown) => {
        // A transient script failure must not poison the next payment attempt.
        stripePromise = undefined;
        throw error;
      });
  }
  return stripePromise;
};

// Callers await this inside their payment handler's try/catch. Nothing starts
// a checkout (or loads the SDK) when a page merely renders or is prefetched.
export const redirectToCheckout = async (sessionId: string) => {
  const stripe = await getStripe();
  const { error } = await stripe.redirectToCheckout({ sessionId });
  if (error) throw error;
};
