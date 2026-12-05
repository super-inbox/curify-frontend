import { Suspense } from "react";
import ToolsNavigation from "../../ToolsNavigation";
import McpAuthorize from "./McpAuthorize";

export const metadata = { title: "Connect Curify — ASL MCP", robots: { index: false, follow: false } };
export default function AuthorizePage() {
  return <main className="min-h-screen"><ToolsNavigation /><Suspense><McpAuthorize /></Suspense></main>;
}
