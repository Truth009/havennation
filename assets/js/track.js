// Tells Microsoft Clarity about the actions that matter, so recordings can be filtered by them
// (Clarity > Recordings > Filters > Custom events / Custom tags). Nothing personal is sent.
(() => {
  const ev = (name) => { try { window.clarity && window.clarity("event", name); } catch {} };
  const tag = (k, v) => { try { window.clarity && window.clarity("set", k, v); } catch {} };
  const app = (location.pathname.match(/^\/([a-z]+haven)\//) || [])[1];
  if (app) tag("app_page", app);
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a, button");
    if (!a) return;
    const href = a.getAttribute("href") || "";
    if (/\.exe(\?|$)/i.test(href) || /releases\/(latest|download)/.test(href)) { ev("download_click"); ev("download_" + (app || "home")); }
    else if (/\.apk(\?|$)/i.test(href)) ev("android_download_click");
    else if (/wa\.me|whatsapp/i.test(href)) ev(/buy|plan/i.test(decodeURIComponent(href)) ? "whatsapp_buy_click" : "whatsapp_click");
    else if (/^tel:/.test(href)) ev("call_click");
    else if (/#prices$/.test(href)) ev("prices_link_click");
    else if (a.id === "chatBtn" || a.closest(".chat-btn")) ev("chat_open");
  }, { capture: true, passive: true });
  document.addEventListener("submit", (e) => {
    const id = e.target.id || "";
    if (id === "rvForm") ev("review_sent"); else if (id === "leadForm") ev("lead_form_sent"); else if (id === "chatForm") ev("chat_message");
  }, { capture: true });
  document.addEventListener("change", (e) => { if (e.target.matches("[data-cur]")) { ev("currency_changed"); tag("currency", e.target.value); } });
  // Saw the prices (scrolled to them)
  const pr = document.getElementById("prices");
  if (pr && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(([x]) => { if (x.isIntersecting) { ev("saw_prices"); io.disconnect(); } }, { threshold: 0.3 });
    io.observe(pr);
  }
  const cur = document.querySelector("[data-cur]");
  if (cur) setTimeout(() => tag("currency", cur.value), 1500);
})();
