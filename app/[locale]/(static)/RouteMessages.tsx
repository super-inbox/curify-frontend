"use client";

import { NextIntlClientProvider, useLocale, useMessages } from "next-intl";

export default function RouteMessages({ children, extra }: {
  children: React.ReactNode;
  extra: Partial<ReturnType<typeof useMessages>>;
}) {
  // next-intl replaces messages when nested. Merge on the client so shared
  // strings are sent only once and survive client-side navigation.
  const shared = useMessages();
  return <NextIntlClientProvider locale={useLocale()} messages={{ ...shared, ...extra }}>{children}</NextIntlClientProvider>;
}
