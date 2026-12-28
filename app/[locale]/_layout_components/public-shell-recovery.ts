// Runs independently of the React bundle. Never interpolate request data here.
// The healthy path installs listeners only. No DOM copies or layout reads.
export const publicShellRecovery = String.raw`(() => {
  const root = document.documentElement;
  const url = location.pathname + location.search;
  const lang = root.lang;
  const selector = 'link[rel="canonical"], link[hreflang], meta[name="description"], meta[name="robots"]';
  let observer, onParsed;
  let timer = setTimeout(stop, 120000);
  function stop() {
    window.removeEventListener("error", onFailure, true);
    window.removeEventListener("pagehide", stop);
    window.removeEventListener("curify:shell-mounted", stop);
    if (onParsed) document.removeEventListener("DOMContentLoaded", onParsed);
    observer?.disconnect();
    clearTimeout(timer);
  }
  function onFailure(event) {
    const script = event.target;
    if (!(script instanceof HTMLScriptElement) || !script.src ||
        !new URL(script.src).pathname.startsWith("/_next/static/chunks/")) return;
    window.removeEventListener("error", onFailure, true);
    clearTimeout(timer);
    timer = setTimeout(stop, 15000);

    // An early network error may precede the streamed main or metadata.
    // Capture SSR before React commits its global error document.
    let copy, title, metadata, styles;
    function check() {
      if (location.pathname + location.search !== url) return stop();
      const main = document.querySelector("body main");
      if (root.id !== "__next_error__") {
        if (main && !copy && document.head.querySelector('link[rel="canonical"]')) {
          copy = main.cloneNode(true);
          title = document.title;
          metadata = Array.from(document.head.querySelectorAll(selector), el => el.cloneNode(true));
          styles = Array.from(document.head.querySelectorAll('link[rel="stylesheet"]'));
        }
        return;
      }
      if (!copy || main || !document.body) return;
      stop();
      // Read-only HTML. Keep ordinary navigation, never replay scripts or
      // let a form silently fall back to native submission without React.
      copy.querySelectorAll("script, iframe, dialog, [role=dialog]").forEach(el => el.remove());
      copy.querySelectorAll("button, input, textarea, select").forEach(el => el.disabled = true);
      copy.querySelectorAll('[role="button"], [contenteditable]').forEach(el => el.inert = true);
      copy.querySelectorAll("form").forEach(form => form.addEventListener("submit", e => e.preventDefault()));
      root.removeAttribute("id");
      root.lang = lang;
      document.title = title;
      document.head.querySelectorAll(selector).forEach(node => node.remove());
      document.head.append(...metadata);
      for (const style of styles) if (!style.isConnected) document.head.append(style);
      const retry = document.createElement("a");
      retry.dataset.shellRecovery = "true";
      retry.href = location.origin + url;
      retry.style.cssText = "display:block;padding:12px;text-align:center;text-decoration:underline";
      retry.textContent = ({
        zh: "只读模式 · 重新加载以恢复互动功能",
        fr: "Lecture seule · Recharger pour réactiver les outils",
        es: "Solo lectura · Recargar para activar las herramientas",
        de: "Nur Lesen · Neu laden, um die Funktionen zu aktivieren",
        ja: "閲覧専用 · 再読み込みしてツールを有効にする",
        ko: "읽기 전용 · 도구를 다시 사용하려면 새로고침하세요",
        hi: "केवल पढ़ने के लिए · टूल चालू करने के लिए फिर लोड करें",
        tr: "Salt okunur · Araçları etkinleştirmek için yeniden yükleyin",
        ru: "Только чтение · Обновить страницу для подключения инструментов"
      })[lang] || "Read-only view · Reload to restore interactive tools";
      document.body.replaceChildren(retry, copy);
    }
    if (document.readyState === "loading") {
      onParsed = () => {
        if (root.id === "__next_error__") return;
        copy = null;
        check();
      };
      document.addEventListener("DOMContentLoaded", onParsed, { once: true });
    }
    observer = new MutationObserver(check);
    observer.observe(root, { attributes: true, attributeFilter: ["id"], childList: true, subtree: true });
    check();
  }
  window.addEventListener("error", onFailure, true);
  window.addEventListener("pagehide", stop);
  window.addEventListener("curify:shell-mounted", stop);
})();`;
