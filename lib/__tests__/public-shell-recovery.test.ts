// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { publicShellRecovery } from "@/app/[locale]/_layout_components/public-shell-recovery";

function start() {
  document.documentElement.removeAttribute("id");
  document.documentElement.lang = "fr";
  document.head.innerHTML = `<title>Guide</title><link rel="canonical" href="/guide">
    <link rel="alternate" hreflang="en" href="/en"><meta name="robots" content="noindex">`;
  document.body.innerHTML = `<main><h1>Guide</h1><a href="/next">Next</a>
    <form><input><button>Send</button></form><script></script></main>`;
  window.eval(publicShellRecovery);
}

function fail(src = "/_next/static/chunks/shared.js") {
  const script = document.createElement("script");
  script.src = src;
  document.head.append(script);
  script.dispatchEvent(new Event("error"));
}

async function crash() {
  document.documentElement.id = "__next_error__";
  document.head.innerHTML = "";
  document.body.innerHTML = "Application error";
  await Promise.resolve();
}

afterEach(() => {
  window.dispatchEvent(new Event("pagehide"));
  history.replaceState(null, "", "/");
});

it("restores only read-only content and original SEO metadata once", async () => {
  start();
  fail();
  await crash();
  expect(document.querySelector("h1")?.textContent).toBe("Guide");
  expect(document.title).toBe("Guide");
  expect(document.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
  expect(document.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe("/guide");
  expect(document.querySelector('link[hreflang="en"]')).toBeTruthy();
  expect(document.querySelector('meta[name="robots"]')?.getAttribute("content")).toBe("noindex");
  expect(document.querySelector("[data-shell-recovery]")?.textContent).toContain("Lecture seule");
  expect(document.querySelector("main a")?.getAttribute("href")).toBe("/next");
  expect(document.querySelector("main script, button:enabled, input:enabled")).toBeNull();
  expect(document.querySelector("form")?.dispatchEvent(new Event("submit", {cancelable:true}))).toBe(false);
  await crash();
  expect(document.querySelector("main")).toBeNull();
});

it("does not replace a healthy DOM on a chunk error", async () => {
  start();
  const button = document.querySelector("button");
  fail();
  document.body.append("more");
  await Promise.resolve();
  expect(document.querySelector("button")).toBe(button);
  expect(button?.disabled).toBe(false);
});

it.each(["unrelated", "mounted", "navigation", "pagehide"])("ignores %s errors", async mode => {
  start();
  if (mode === "mounted") window.dispatchEvent(new Event("curify:shell-mounted"));
  fail(mode === "unrelated" ? "/analytics.js" : undefined);
  if (mode === "navigation") history.pushState(null, "", "/other");
  if (mode === "pagehide") window.dispatchEvent(new Event("pagehide"));
  await crash();
  expect(document.querySelector("main")).toBeNull();
});

it("waits for streamed content and preserves a localized retry URL", async () => {
  history.replaceState(null, "", "/fr/guide?src=search");
  start();
  document.body.replaceChildren();
  fail();
  document.body.innerHTML = "<main><h1>Exemple</h1></main>";
  await Promise.resolve();
  await crash();
  expect(document.querySelector("main h1")?.textContent).toBe("Exemple");
  expect(document.querySelector("a")?.href).toBe(location.origin + "/fr/guide?src=search");
});

it("does not override a Next error without a failed chunk", async () => {
  start();
  await crash();
  expect(document.body.textContent).toBe("Application error");
  expect(document.querySelector("link[rel=canonical]")).toBeNull();
});
