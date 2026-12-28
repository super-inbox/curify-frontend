// This bootstrap must run while parsing the original HTML, before React starts.
// A component in the application's failed chunk cannot handle this error.
export const articleRecovery = String.raw`(() => {
  const article = document.currentScript?.closest("article");
  if (!article) return;
  const path = location.pathname;
  const root = document.documentElement;
  const title = document.title;
  const lang = root.lang;
  const selector =
    'link[rel="canonical"], link[hreflang], meta[name="description"], meta[name="robots"]';
  const metadata = Array.from(document.head.querySelectorAll(selector), el => el.cloneNode(true));
  const stop = () => {
    window.removeEventListener("error", onFailure, true);
    window.removeEventListener("pagehide", stop);
    clearTimeout(expiry);
  };
  const expiry = setTimeout(stop, 120000);
  function onFailure(event) {
    const script = event.target;
    if (!(script instanceof HTMLScriptElement) ||
        !new URL(script.src, location.href).pathname.startsWith("/_next/static/chunks/") ||
        !article?.isConnected || location.pathname !== path) return;
    stop();
    // Only copy on an actual chunk failure. Do not replay scripts or expose
    // controls which depend on a working client runtime.
    const copy = article.cloneNode(true);
    copy.querySelectorAll("script, form, button, input, select, textarea").forEach(el => el.remove());
    const observer = new MutationObserver(() => {
      if (location.pathname !== path) return observer.disconnect();
      if (document.documentElement.id !== "__next_error__" || document.querySelector("article")) return;
      observer.disconnect();
      document.documentElement.removeAttribute("id");
      document.documentElement.lang = lang;
      document.title = title;
      document.head.querySelectorAll(selector).forEach(node => node.remove());
      document.head.append(...metadata);
      const main = document.createElement("main");
      main.dataset.articleRecovery = "true";
      const retry = document.createElement("a");
      retry.href = location.href;
      main.style.cssText = "max-width:76ch;margin:auto;padding:16px;line-height:1.6;overflow-wrap:anywhere";
      copy.className = "";
      copy.querySelectorAll("img").forEach(img => {
        img.style.maxWidth = "100%";
        img.style.height = "auto";
      });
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
      main.append(retry, copy);
      document.body.replaceChildren(main);
    });
    observer.observe(root, { attributes: true, attributeFilter: ["id"], childList: true, subtree: true });
    setTimeout(() => observer.disconnect(), 15000);
  }
  window.addEventListener("error", onFailure, true);
  window.addEventListener("pagehide", stop);
})();`;
