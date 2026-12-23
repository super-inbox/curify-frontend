import { getMessages, setRequestLocale } from "next-intl/server";
import { staticMessages } from "@/lib/client-messages";
import RouteMessages from "../RouteMessages";

export default async function TopicMessagesLayout({ children, params }: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const extra = staticMessages(await getMessages(), "topics");
  return <RouteMessages extra={extra}>{children}</RouteMessages>;
}
