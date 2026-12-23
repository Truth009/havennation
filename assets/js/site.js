// Haven Nation site: builds the app grid and showcase from apps.js, fills the download buttons
// with the latest installer from each app's GitHub releases, and runs the motion.
(() => {
  const APPS = window.HN_APPS;
  const $ = (s, el = document) => el.querySelector(s);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const vars = (a) => `--c3:${a.c[0]};--c4:${a.c[1]};--c5:${a.c[2]};--c6:${a.c[3]}`;
  const WIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5.5l7.4-1v7.1H3zM11.4 4.3L21 3v8.6h-9.6zM3 12.5h7.4v7.1L3 18.6zM11.4 12.5H21V21l-9.6-1.3z"/></svg>';
  const DROID = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9h10v8a1.5 1.5 0 0 1-1.5 1.5H15v2.5a1.2 1.2 0 0 1-2.4 0V18.5h-1.2v2.5a1.2 1.2 0 0 1-2.4 0V18.5h-.5A1.5 1.5 0 0 1 7 17zM5 9.5a1.2 1.2 0 0 1 2.4 0v5a1.2 1.2 0 0 1-2.4 0zm13.6 0a1.2 1.2 0 0 1 2.4 0v5a1.2 1.2 0 0 1-2.4 0zM7.1 8a5 5 0 0 1 2.6-3.8l-.9-1.6.5-.3 1 1.6a5.2 5.2 0 0 1 3.4 0l1-1.6.5.3-.9 1.6A5 5 0 0 1 16.9 8zM10 6a.6.6 0 1 0 0 1.2A.6.6 0 0 0 10 6zm4 0a.6.6 0 1 0 0 1.2A.6.6 0 0 0 14 6z"/></svg>';
  const releases = (k) => `https://github.com/Truth009/${k}-releases/releases/latest`;
  const dlButtons = (a, extra = "") => `
    <a class="dl ${extra}" data-dl="${a.key}" data-kind="exe" href="${releases(a.key)}" rel="noopener">${WIN}<span>Download for Windows<small data-meta>Free 21-day trial</small></span></a>
    ${a.android ? `<a class="dl alt" data-dl="${a.key}" data-kind="apk" href="${releases(a.key)}" rel="noopener">${DROID}<span>Android phone<small data-meta>APK</small></span></a>` : ""}`;

  /* ---------- app grid ---------- */
  $("#grid").innerHTML = APPS.map((a, i) => `
    <article class="card reveal" style="${vars(a)};--d:${(i % 3) * 0.07}s" id="app-${a.key}">
      <div class="card-in">
        <div class="card-top"><img src="assets/icons/${a.key}.png" alt="" width="64" height="64" loading="lazy"><div><h3>${esc(a.name)}</h3><p class="for">${esc(a.for)}</p></div></div>
        <p class="line">${esc(a.line)}</p>
        <ul>${a.features.slice(0, 4).map(([t, d]) => `<li><span><b style="color:#0f172a">${esc(t)}</b> · ${esc(d)}</span></li>`).join("")}</ul>
        <div class="card-foot">${dlButtons(a)}<a class="more" href="${a.key}/">All about ${esc(a.name)} →</a><a class="more" href="#showcase" data-show="${a.key}">See it working here</a></div>
      </div>
    </article>`).join("");

  /* ---------- marquee ---------- */
  const kinds = APPS.map((a) => `<span><img src="assets/icons/${a.key}.png" alt="">${esc(a.for)}</span>`).join("");
  $("#marquee").innerHTML = kinds + kinds;

  /* ---------- downloads: latest release from GitHub ---------- */
  const mb = (n) => `${Math.round(n / 1048576)} MB`;
  async function latest(key) {
    const cacheKey = `hn-rel-${key}`;
    try { const c = JSON.parse(sessionStorage.getItem(cacheKey) || "null"); if (c && Date.now() - c.t < 3600e3) return c.d; } catch {}
    const r = await fetch(`https://api.github.com/repos/Truth009/${key}-releases/releases/latest`, { headers: { Accept: "application/vnd.github+json" } });
    if (!r.ok) throw new Error(r.status);
    const j = await r.json();
    const pick = (re) => j.assets.find((x) => re.test(x.name));
    const d = { v: j.tag_name, exe: pick(/\.exe$/i), apk: pick(/\.apk$/i) };
    const slim = (x) => x && { url: x.browser_download_url, size: x.size };
    const out = { v: d.v, exe: slim(d.exe), apk: slim(d.apk) };
    try { sessionStorage.setItem(cacheKey, JSON.stringify({ t: Date.now(), d: out })); } catch {}
    return out;
  }
  const relCache = {};
  function fillDownloads(root = document) {
    root.querySelectorAll("[data-dl]").forEach((el) => {
      const key = el.dataset.dl;
      (relCache[key] ||= latest(key)).then((d) => {
        const f = d[el.dataset.kind];
        if (!f) return;
        el.href = f.url;
        const m = el.querySelector("[data-meta]");
        if (m) m.textContent = `${d.v} · ${mb(f.size)}${el.dataset.kind === "exe" && key !== "counthaven" ? " · 21 days free" : ""}`;
      }).catch(() => {});
    });
  }
  fillDownloads();

  /* ---------- showcase ---------- */
  const sc = $("#showcase");
  const tabs = $("#scTabs"), screen = $("#scScreen"), thumbs = $("#scThumbs"), info = $("#scInfo");
  tabs.innerHTML = APPS.map((a, i) => `<button class="sc-tab" role="tab" aria-selected="${i === 0}" data-i="${i}"><img src="assets/icons/${a.key}.png" alt="">${esc(a.name)}<i class="bar"></i></button>`).join("");
  let cur = -1, shot = 0, timer = null, auto = !reduce;
  const DUR = 7000;
  function setShot(j) {
    const imgs = screen.querySelectorAll("img");
    imgs.forEach((im, k) => im.classList.toggle("on", k === j));
    thumbs.querySelectorAll("button").forEach((b, k) => b.setAttribute("aria-pressed", k === j));
    shot = j;
  }
  // Five stars under each app. With real reviews they show the real average; until then they invite a rating.
  function rateRow(a) {
    const rs = (window.HN_REVIEWS || []).filter((r) => r.app === a.key);
    const avg = rs.length ? rs.reduce((t, r) => t + r.stars, 0) / rs.length : 5;
    const stars = [1, 2, 3, 4, 5].map((n) => `<button type="button" class="${n <= Math.round(avg) ? "on" : ""}" data-write="${a.key}" data-stars="${n}" aria-label="Rate ${esc(a.name)} ${n} out of 5">★</button>`).join("");
    const label = rs.length ? `<b>${avg.toFixed(1)}</b><a href="#reviews" data-rv="${a.key}">${rs.length} review${rs.length > 1 ? "s" : ""}</a>` : `<span>Rate ${esc(a.name)}</span>`;
    return `<div class="sc-rate">${stars}${label}</div>`;
  }
  function show(i, user = false) {
    if (user) auto = false;
    const a = APPS[i];
    cur = i;
    sc.style.setProperty("--a3", a.c[0]); sc.style.setProperty("--a4", a.c[1]); sc.style.setProperty("--a5", a.c[2]); sc.style.setProperty("--a6", a.c[3]);
    tabs.querySelectorAll(".sc-tab").forEach((t, k) => {
      t.setAttribute("aria-selected", k === i);
      const bar = t.querySelector(".bar");
      bar.classList.remove("run");
      if (k === i && auto) { void bar.offsetWidth; bar.style.setProperty("--dur", DUR + "ms"); bar.classList.add("run"); }
    });
    const tab = tabs.children[i];
    if (user || matchMedia("(max-width: 1100px)").matches) tabs.scrollTo({ left: tab.offsetLeft - tabs.clientWidth / 2 + tab.clientWidth / 2, behavior: reduce ? "auto" : "smooth" });
    $("#scTitle").textContent = `${a.name} — ${a.shots[0][1]}`;
    screen.innerHTML = a.shots.map(([s, label]) => `<img src="assets/shots/app/${a.key}-${s}-sm.webp" srcset="assets/shots/app/${a.key}-${s}-sm.webp 1280w, assets/shots/app/${a.key}-${s}.webp 2560w" sizes="(max-width: 900px) 100vw, 760px" alt="${esc(a.name)}: ${esc(label)}" width="1280" height="800">`).join("");
    thumbs.innerHTML = a.shots.length > 1 ? a.shots.map(([, label], k) => `<button type="button" data-k="${k}" aria-pressed="${k === 0}">${esc(label)}</button>`).join("") : "";
    requestAnimationFrame(() => requestAnimationFrame(() => setShot(0)));
    info.innerHTML = `<div class="fade-swap">
      <div class="head"><img src="assets/icons/${a.key}.png" alt="" width="72" height="72"><div><h3>${esc(a.name)}</h3><p class="for">For ${esc(a.for.toLowerCase())}</p></div></div>
      ${rateRow(a)}
      <p class="line">${esc(a.line)}</p>
      <ul>${a.features.map(([t, d]) => `<li><b>${esc(t)}</b><span>${esc(d)}</span></li>`).join("")}</ul>
      <div class="dls">${dlButtons(a)}</div></div>`;
    fillDownloads(info);
    clearTimeout(timer);
    if (auto) timer = setTimeout(() => { if (auto && inView) show((cur + 1) % APPS.length); }, DUR);
  }
  tabs.addEventListener("click", (e) => { const b = e.target.closest(".sc-tab"); if (b) show(+b.dataset.i, true); });
  tabs.addEventListener("keydown", (e) => {
    if (!["ArrowRight", "ArrowLeft"].includes(e.key)) return;
    const n = (cur + (e.key === "ArrowRight" ? 1 : APPS.length - 1)) % APPS.length;
    show(n, true); tabs.children[n].focus();
  });
  thumbs.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    auto = false; clearTimeout(timer); tabs.querySelectorAll(".bar").forEach((x) => x.classList.remove("run"));
    setShot(+b.dataset.k); $("#scTitle").textContent = `${APPS[cur].name} — ${APPS[cur].shots[+b.dataset.k][1]}`;
  });
  let inView = false;
  new IntersectionObserver(([e]) => {
    const was = inView; inView = e.isIntersecting;
    if (inView && !was && auto) show(cur < 0 ? 0 : cur);
  }, { threshold: 0.35 }).observe(sc);
  // Ad links: ?app=pharmhaven opens the page on that app (showcase + its screens).
  const want = new URLSearchParams(location.search).get("app");
  const wi = APPS.findIndex((a) => a.key === want);
  if (wi >= 0) {
    show(wi, true);
    document.title = `${APPS[wi].name} — ${APPS[wi].for} | Haven Nation`;
    addEventListener("load", () => setTimeout(() => sc.scrollIntoView({ behavior: "smooth", block: "start" }), 350));
  } else show(0);
  document.addEventListener("click", (e) => {
    const m = e.target.closest("[data-show]"); if (!m) return;
    const i = APPS.findIndex((a) => a.key === m.dataset.show);
    if (i >= 0) show(i, true);
  });
  // the device leans toward the mouse
  const stage = $(".sc-stage");
  if (!reduce && matchMedia("(hover: hover)").matches) {
    stage.addEventListener("mousemove", (e) => {
      const r = stage.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      const d = $(".device"); d.style.setProperty("--dy", `${x * 8}deg`); d.style.setProperty("--dx", `${-y * 6}deg`);
    });
    stage.addEventListener("mouseleave", () => { const d = $(".device"); d.style.removeProperty("--dy"); d.style.removeProperty("--dx"); });
  }

  /* ---------- card tilt + spotlight ---------- */
  if (!reduce && matchMedia("(hover: hover)").matches) {
    document.querySelectorAll(".card").forEach((c) => {
      c.addEventListener("mousemove", (e) => {
        const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.style.setProperty("--mx", `${x * 100}%`); c.style.setProperty("--my", `${y * 100}%`);
        c.style.setProperty("--ty", `${(x - 0.5) * 7}deg`); c.style.setProperty("--tx", `${(0.5 - y) * 7}deg`);
      });
      c.addEventListener("mouseleave", () => { c.style.setProperty("--tx", "0deg"); c.style.setProperty("--ty", "0deg"); });
    });
  }

  /* ---------- hero globe + orbiting app icons ---------- */
  const mer = $("#meridians");
  const NM = 7;
  for (let i = 0; i < NM; i++) mer.insertAdjacentHTML("beforeend", `<ellipse cx="200" cy="200" rx="10" ry="130"/>`);
  const els = [...mer.children];
  const orbit = $("#orbitIcons");
  orbit.innerHTML = APPS.map((a) => `<a href="#app-${a.key}" aria-label="${esc(a.name)}"><img src="assets/icons/${a.key}.png" alt=""><span class="tip">${esc(a.name)}</span></a>`).join("");
  const icons = [...orbit.children];
  const box = $("#orbit");
  const ring = { l1: $("#l1"), l2: $("#l2"), l3: $("#l3") };
  let t0 = performance.now(), heroOn = true;
  // Not shown (the hero video replaces the orbit and stars): no animation loops, saves phones' battery.
  const orbitShown = box.offsetParent !== null && getComputedStyle(box).display !== "none";
  new IntersectionObserver(([e]) => { heroOn = e.isIntersecting && orbitShown; }).observe(box);
  function frame(now) {
    const t = reduce ? 0.6 : (now - t0) / 1000;
    if (heroOn || reduce) {
      els.forEach((el, i) => {
        const a = t * 0.35 + (i * Math.PI) / NM;
        const c = Math.cos(a);
        el.setAttribute("rx", Math.abs(c) * 130);
        el.setAttribute("stroke-opacity", Math.sin(a) > 0 ? 0.85 : 0.22);
      });
      const lp = (p, rx = 215, ry = 66) => [200 + rx * Math.cos(p), 200 + ry * Math.sin(p)];
      [[ring.l1, t * 0.5], [ring.l2, t * 0.5 + 2.3], [ring.l3, t * 0.5 + 4.1]].forEach(([el, p]) => { const [x, y] = lp(p); el.setAttribute("cx", x); el.setAttribute("cy", y); });
      // The apps go round the globe like electrons: a flat, tilted ring, in front of and behind it.
      const W = box.clientWidth, S = W * 0.12;
      icons.forEach((ic, i) => {
        const p = t * 0.22 + (i / icons.length) * Math.PI * 2;
        const tilt = -20 * Math.PI / 180; // the gold ring's angle
        const ex = Math.cos(p) * W * 0.82 * 215 / 400, ey = Math.sin(p) * W * 0.82 * 66 / 400; // on the gold ring
        const x = W / 2 + ex * Math.cos(tilt) - ey * Math.sin(tilt) - S / 2;
        const y = W / 2 + ex * Math.sin(tilt) + ey * Math.cos(tilt) - S / 2;
        const depth = Math.sin(p); // >0: in front of the globe
        const sc = 0.7 + 0.3 * (depth + 1) / 2;
        ic.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${sc})`;
        ic.style.zIndex = depth > 0 ? 10 : 1;
        ic.style.opacity = 0.55 + 0.45 * (depth + 1) / 2;
      });
    }
    if (!reduce && orbitShown) (heroOn ? requestAnimationFrame(frame) : setTimeout(() => requestAnimationFrame(frame), 500));
  }
  if (orbitShown) requestAnimationFrame(frame);
  // the whole globe leans toward the mouse
  if (!reduce && matchMedia("(hover: hover)").matches) {
    addEventListener("mousemove", (e) => {
      const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
      box.style.setProperty("--ry", `${x * 10}deg`); box.style.setProperty("--rx", `${-y * 8}deg`);
      const g = $(".cursor-glow"); g.style.setProperty("--x", `${e.clientX}px`); g.style.setProperty("--y", `${e.clientY}px`);
    }, { passive: true });
  }

  /* ---------- stars ---------- */
  const cv = $("#stars"), ctx = cv.getContext("2d");
  let stars = [];
  function sizeStars() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = cv.clientWidth * dpr; cv.height = cv.clientHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round((cv.clientWidth * cv.clientHeight) / 9000);
    stars = Array.from({ length: n }, () => ({ x: Math.random() * cv.clientWidth, y: Math.random() * cv.clientHeight, r: Math.random() * 1.3 + 0.2, s: Math.random() * 0.25 + 0.04, p: Math.random() * 6 }));
  }
  function drawStars(now) {
    ctx.clearRect(0, 0, cv.clientWidth, cv.clientHeight);
    for (const s of stars) {
      if (!reduce) { s.y -= s.s; if (s.y < -2) { s.y = cv.clientHeight + 2; s.x = Math.random() * cv.clientWidth; } }
      const a = 0.25 + 0.55 * Math.abs(Math.sin(now / 1400 + s.p));
      ctx.fillStyle = `rgba(184, 134, 43, ${a * .6})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
    if (!reduce && heroOn) requestAnimationFrame(drawStars); else if (!reduce) setTimeout(() => requestAnimationFrame(drawStars), 400);
  }
  const starsShown = cv.offsetParent !== null && getComputedStyle(cv).display !== "none";
  if (starsShown) { sizeStars(); addEventListener("resize", sizeStars); requestAnimationFrame(drawStars); }

  /* ---------- reveal, counters, steps line ---------- */
  const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
  const cio = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    cio.unobserve(e.target);
    const el = e.target, end = +el.dataset.count, suf = el.dataset.suffix || "", t1 = performance.now();
    const tick = (now) => { const k = Math.min(1, (now - t1) / 1400), v = Math.round(end * (1 - Math.pow(1 - k, 3))); el.textContent = v + suf; if (k < 1) requestAnimationFrame(tick); };
    reduce ? (el.textContent = end + suf) : requestAnimationFrame(tick);
  }), { threshold: 0.3 });
  document.querySelectorAll("[data-count]").forEach((el) => cio.observe(el));
  const steps = $("#steps");
  const stepLine = () => {
    const r = steps.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, (innerHeight * 0.75 - r.top) / (r.height + innerHeight * 0.25)));
    steps.style.setProperty("--p", reduce ? 1 : p.toFixed(3));
  };

  /* ---------- nav ---------- */
  const nav = $(".nav"), burger = $("#burger"), links = $("#navLinks");
  let ticking = false;
  const onScroll = () => { if (ticking) return; ticking = true; requestAnimationFrame(() => { ticking = false; nav.classList.toggle("solid", scrollY > 30); if (steps) stepLine(); }); };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  burger.addEventListener("click", () => { const o = !links.classList.contains("open"); links.classList.toggle("open", o); burger.setAttribute("aria-expanded", o); });
  links.addEventListener("click", (e) => { if (e.target.closest("a")) { links.classList.remove("open"); burger.setAttribute("aria-expanded", "false"); } });
  $("#year").textContent = new Date().getFullYear();
})();

// Logo globe spins (SVG animation); keep it still for people who turn motion off.
if (matchMedia("(prefers-reduced-motion: reduce)").matches) document.querySelectorAll("svg").forEach((s) => s.pauseAnimations?.());

// Hero video: only on wide screens, never on data saver or when motion is turned off.
// Phones and slow connections keep the still picture (no 1.5 MB download).
(() => {
  const v = document.getElementById("heroVideo");
  if (!v) return;
  const c = navigator.connection || {};
  if (innerWidth <= 820 || c.saveData || /(^|-)2g$/.test(c.effectiveType || "") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const add = (src, type) => { const s = document.createElement("source"); s.src = src; s.type = type; v.appendChild(s); };
  add(v.dataset.webm, "video/webm");
  add(v.dataset.mp4, "video/mp4");
  v.addEventListener("playing", () => v.classList.add("on"), { once: true });
  v.load();
  v.play().catch(() => {});
  // Pause when the hero is off screen (saves battery)
  new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause())).observe(v);
})();
