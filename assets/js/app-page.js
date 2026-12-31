// An app's own page: download buttons get the latest installer from GitHub, and screenshots open
// large (with next / previous and arrow keys). The page reads fine without this script.
(() => {
  const mb = (n) => `${Math.round(n / 1048576)} MB`;
  async function latest(key) {
    const ck = `hn-rel-${key}`;
    try { const c = JSON.parse(sessionStorage.getItem(ck) || "null"); if (c && Date.now() - c.t < 3600e3) return c.d; } catch {}
    const r = await fetch(`https://api.github.com/repos/Truth009/${key}-releases/releases/latest`, { headers: { Accept: "application/vnd.github+json" } });
    if (!r.ok) throw new Error(r.status);
    const j = await r.json();
    const pick = (re) => { const x = j.assets.find((a) => re.test(a.name)); return x && { url: x.browser_download_url, size: x.size }; };
    const d = { v: j.tag_name, exe: pick(/\.exe$/i), apk: pick(/\.apk$/i) };
    try { sessionStorage.setItem(ck, JSON.stringify({ t: Date.now(), d })); } catch {}
    return d;
  }
  const els = document.querySelectorAll("[data-dl]");
  if (els.length) latest(els[0].dataset.dl).then((d) => els.forEach((el) => {
    const f = d[el.dataset.kind];
    if (!f) return;
    el.href = f.url;
    const m = el.querySelector("[data-meta]");
    if (m) m.textContent = `${d.v} · ${mb(f.size)}${el.dataset.kind === "exe" && el.dataset.dl !== "counthaven" ? " · 21 days free" : ""}`;
  })).catch(() => {});

  const box = document.getElementById("lightbox");
  if (!box || !box.showModal) return;
  const shots = [...document.querySelectorAll("[data-zoom]")].map((b) => ({ src: b.querySelector("img").dataset.full || b.querySelector("img").src, cap: ((f) => (f.querySelector("figcaption h3") || f.querySelector("figcaption"))?.textContent.trim() || "")(b.closest("figure")) }));
  const img = box.querySelector("img"), cap = box.querySelector("figcaption");
  let i = 0;
  const show = (n) => { i = (n + shots.length) % shots.length; img.src = shots[i].src; img.alt = shots[i].cap; cap.textContent = `${shots[i].cap}  ·  ${i + 1} / ${shots.length}`; };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-zoom]");
    if (b) { show(+b.dataset.zoom); box.showModal(); return; }
    if (e.target.closest("[data-close]") || e.target === box) box.close();
    if (e.target.closest(".lb-next")) show(i + 1);
    if (e.target.closest(".lb-prev")) show(i - 1);
  });
  box.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") show(i + 1); if (e.key === "ArrowLeft") show(i - 1); });
  let x0 = null;
  box.addEventListener("touchstart", (e) => (x0 = e.touches[0].clientX), { passive: true });
  box.addEventListener("touchend", (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) show(i + (dx < 0 ? 1 : -1)); x0 = null; });
})();

// Prices in the visitor's own money. The page holds US$ prices (what search engines read);
// here they become UGX / KES / TZS / RWF at the rate saved when the site was built.
// Country guess: the device's language region, then its time zone (no outside service, nothing sent).
(() => {
  const data = document.getElementById("hn-rates");
  const pick = document.querySelector("[data-cur]");
  if (!data || !pick) return;
  const { rates, date } = JSON.parse(data.textContent);
  const NAME = { UGX: "Uganda shillings", KES: "Kenya shillings", TZS: "Tanzania shillings", RWF: "Rwanda francs" };
  const BY_REGION = { UG: "UGX", KE: "KES", TZ: "TZS", RW: "RWF" };
  const BY_ZONE = { "Africa/Kampala": "UGX", "Africa/Dar_es_Salaam": "TZS", "Africa/Kigali": "RWF" };
  const guess = () => {
    for (const l of navigator.languages || [navigator.language || ""]) {
      const r = (l.split("-")[1] || "").toUpperCase();
      if (BY_REGION[r]) return BY_REGION[r];
    }
    let tz = "";
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch {}
    if (BY_ZONE[tz]) return BY_ZONE[tz];
    // Windows reports the whole East Africa time zone as Nairobi, so it can't tell Uganda from
    // Kenya or Tanzania: show Uganda shillings (our first market); the picker is right there.
    if (tz === "Africa/Nairobi") return "UGX";
    return "USD";
  };
  // Tidy local amounts: UGX 125,000 rather than UGX 123,917.
  const round = (v, c) => {
    const step = c === "KES" ? (v < 1e3 ? 10 : v < 1e4 ? 50 : v < 1e5 ? 500 : 1000)
      : c === "RWF" ? (v < 1e5 ? 500 : v < 1e6 ? 1000 : 10000)
      : v < 1e5 ? 1000 : v < 1e6 ? 5000 : 10000; // UGX, TZS
    return Math.max(step, Math.round(v / step) * step);
  };
  const fmt = (usd, c) => (c === "USD" ? "$" + usd.toLocaleString("en-US") : `${c} ${round(usd * rates[c], c).toLocaleString("en-US")}`);
  const show = (c, flip) => {
    if (c !== "USD" && !rates[c]) c = "USD";
    pick.value = c;
    document.querySelectorAll(".m[data-usd]").forEach((el) => {
      el.dataset.cu = ""; // stops a count-up that is still running
      el.textContent = fmt(+el.dataset.usd, c);
      const big = el.closest(".pr-price b");
      if (flip && big) { big.classList.remove("pr-flip"); void big.offsetWidth; big.classList.add("pr-flip"); }
      el.closest(".pr-price")?.classList.toggle("pr-long", c !== "USD");
    });
    const note = document.querySelector("[data-cur-note]");
    if (note) note.textContent = c === "USD" ? "Prices in US dollars."
      : `Prices in ${NAME[c]} at the ${date} rate (US$1 = ${c} ${Math.round(rates[c]).toLocaleString("en-US")}), rounded. Plans are priced in US dollars; we confirm the exact amount on WhatsApp before you pay.`;
  };
  let saved = null;
  try { saved = localStorage.getItem("hn-cur"); } catch {}
  show(saved || guess());
  pick.addEventListener("change", () => { try { localStorage.setItem("hn-cur", pick.value); } catch {} show(pick.value, true); });
})();

// Prices motion: cards rise in one by one, the big prices count up, a light follows the mouse.
(() => {
  const sec = document.querySelector(".ap-prices");
  if (!sec || matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  sec.classList.add("pr-anim");
  const countUp = (el) => {
    const text = el.textContent, m = /^(\D*)([\d,]+)(.*)$/.exec(text);
    if (!m) return;
    const to = +m[2].replace(/,/g, ""), t0 = performance.now(), dur = 1100, id = String(t0);
    el.dataset.cu = id;
    const step = (t) => {
      if (el.dataset.cu !== id) return;
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = m[1] + Math.round(to * e).toLocaleString("en-US") + m[3];
      if (k < 1) requestAnimationFrame(step); else el.textContent = text;
    };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    io.disconnect();
    sec.classList.add("in");
    sec.querySelectorAll(".pr-price .m").forEach((el, i) => setTimeout(() => countUp(el), 250 + i * 110));
  }, { threshold: 0.18 });
  io.observe(sec);
  sec.querySelectorAll(".pr-card").forEach((card) => card.addEventListener("pointermove", (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${e.clientX - r.left}px`);
    card.style.setProperty("--my", `${e.clientY - r.top}px`);
  }));
})();

// Logo globe spins (SVG animation); keep it still for people who turn motion off.
if (matchMedia("(prefers-reduced-motion: reduce)").matches) document.querySelectorAll("svg").forEach((s) => s.pauseAnimations?.());
