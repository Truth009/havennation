// Reviews (real ones from reviews.js) and the chat helper that hands over to WhatsApp.
(() => {
  const APPS = window.HN_APPS || [], REVIEWS = window.HN_REVIEWS || [];
  const WA = "971563593858";
  // Free key from web3forms.com (made with your own email). With it, reviews arrive by email silently.
  // Without it, the review is handed to WhatsApp after the thank-you so none are lost.
  const REVIEW_KEY = "8e05f419-dd24-4a35-ba0d-6a709fb99c62";
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const wa = (text) => `https://wa.me/${WA}?text=${encodeURIComponent(text)}`;
  const byKey = Object.fromEntries(APPS.map((a) => [a.key, a]));
  const starRow = (n) => `<span class="rstars" aria-label="${n} out of 5 stars">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= Math.round(n) ? "on" : ""}">★</i>`).join("")}</span>`;

  /* ---------- rating on each app card ---------- */
  APPS.forEach((a) => {
    const top = $(`#app-${a.key} .card-top`); if (!top) return;
    const rs = REVIEWS.filter((r) => r.app === a.key);
    const el = document.createElement("div"); el.className = "rating";
    if (rs.length) {
      const avg = rs.reduce((s, r) => s + r.stars, 0) / rs.length;
      el.innerHTML = `${starRow(avg)}<b>${avg.toFixed(1)}</b><a href="#reviews" data-rv="${a.key}">${rs.length} review${rs.length > 1 ? "s" : ""}</a>`;
    } else {
      el.innerHTML = `${starRow(0)}<a href="#reviews" data-write="${a.key}">Be the first to review</a>`;
    }
    top.after(el);
  });

  /* ---------- reviews section ---------- */
  const tabs = $("#rvTabs"), list = $("#rvList");
  let filter = "all";
  function renderTabs() {
    tabs.hidden = !REVIEWS.length;
    const used = APPS.filter((a) => REVIEWS.some((r) => r.app === a.key));
    tabs.innerHTML = [`<button class="rv-tab${filter === "all" ? " on" : ""}" data-f="all">All apps</button>`]
      .concat(APPS.map((a) => { const n = REVIEWS.filter((r) => r.app === a.key).length;
        return `<button class="rv-tab${filter === a.key ? " on" : ""}" data-f="${a.key}" style="--c4:${a.c[1]}"><img src="/assets/icons/${a.key}.png" alt="">${esc(a.name)}${n ? ` <span>${n}</span>` : ""}</button>`; })).join("");
    void used;
  }
  function renderList() {
    const rs = REVIEWS.filter((r) => filter === "all" || r.app === filter);
    if (!rs.length) {
      const a = byKey[filter];
      list.innerHTML = `<div class="rv-empty"><div class="rv-empty-stars">${starRow(5)}</div>
        <h3>${a ? `No ${esc(a.name)} reviews yet.` : "Our first reviews are on the way."}</h3>
        <p>We only show reviews from real customers. Using ${a ? esc(a.name) : "a Haven app"}? Tell other business owners how it's going.</p>
        <button class="btn btn-gold btn-sm" data-write="${a ? a.key : ""}">Write a review</button></div>`;
      return;
    }
    list.innerHTML = rs.map((r, i) => { const a = byKey[r.app] || { name: r.app, c: ["#f2b544", "#f2b544", "#f2b544", "#f2b544"], key: r.app };
      return `<figure class="rv reveal in" style="--c4:${a.c[1]};--d:${(i % 3) * .06}s">
        <div class="rv-top">${starRow(r.stars)}<span class="rv-app"><img src="/assets/icons/${a.key}.png" alt="">${esc(a.name)}</span></div>
        <blockquote>“${esc(r.text)}”</blockquote>
        <figcaption><b>${esc(r.name)}</b>${esc([r.business, r.town].filter(Boolean).join(" · "))}${r.date ? `<time>${esc(r.date)}</time>` : ""}</figcaption></figure>`; }).join("");
  }
  if (tabs && list) {
    renderTabs(); renderList();
    tabs.addEventListener("click", (e) => { const b = e.target.closest("[data-f]"); if (!b) return; filter = b.dataset.f; renderTabs(); renderList(); });
  }
  /* ---------- reviews block on each app page ---------- */
  document.querySelectorAll("[data-app-reviews]").forEach((box) => {
    const a = byKey[box.dataset.appReviews]; if (!a) return;
    const rs = REVIEWS.filter((r) => r.app === a.key);
    const avg = rs.length ? rs.reduce((t, r) => t + r.stars, 0) / rs.length : 0;
    box.innerHTML = rs.length
      ? `<div class="ap-rv-sum">${starRow(avg)}<b>${avg.toFixed(1)}</b><span>${rs.length} review${rs.length > 1 ? "s" : ""} from real ${esc(a.name)} users</span></div>
        <div class="rv-grid">${rs.map((r) => `<figure class="rv in"><div class="rv-top">${starRow(r.stars)}</div><blockquote>“${esc(r.text)}”</blockquote>
        <figcaption><b>${esc(r.name)}</b>${esc([r.business, r.town].filter(Boolean).join(" · "))}${r.date ? `<time>${esc(r.date)}</time>` : ""}</figcaption></figure>`).join("")}</div>
        <button class="btn btn-gold btn-sm" data-write="${a.key}">Write a review</button>`
      : `<div class="rv-empty"><div class="rv-empty-stars">${starRow(5)}</div><h3>Be the first to review ${esc(a.name)}</h3>
        <p>We only show reviews from real customers. Using ${esc(a.name)}? Tell other business owners how it's going.</p>
        <button class="btn btn-gold btn-sm" data-write="${a.key}">Write a review</button></div>`;
  });

  document.addEventListener("click", (e) => {
    const r = e.target.closest("[data-rv]"); if (r && tabs) { filter = r.dataset.rv; renderTabs(); renderList(); }
    const w = e.target.closest("[data-write]"); if (w) { e.preventDefault(); openReview(w.dataset.write, +w.dataset.stars || 5); }
  });

  /* ---------- write a review (sent to us on WhatsApp, we add it after checking) ---------- */
  const dlg = $("#rvDialog"), form = $("#rvForm");
  const sel = form && form.elements.app;
  if (sel) sel.innerHTML = APPS.map((a) => `<option value="${a.key}">${esc(a.name)}</option>`).join("");
  let stars = 5;
  const paint = () => form.querySelectorAll(".pick i").forEach((s, i) => s.classList.toggle("on", i < stars));
  function openReview(key, n = 5) {
    if (!dlg) return;
    if (key && sel) sel.value = key;
    stars = n; paint(); form.querySelector(".rv-sent").hidden = true; form.querySelector(".rv-fields").hidden = false;
    dlg.showModal ? dlg.showModal() : dlg.setAttribute("open", "");
  }
  // havennation.app/review (and /review/tillhaven) opens the form straight away: for QR codes,
  // receipts and WhatsApp messages.
  const wr = /^#write-review(?:-([a-z]+))?$/.exec(location.hash);
  if (wr && dlg) { const k = APPS.some((a) => a.key === wr[1]) ? wr[1] : ""; setTimeout(() => { $("#reviews")?.scrollIntoView(); openReview(k); }, 300); }
  if (form) {
    form.querySelector(".pick").addEventListener("click", (e) => { const s = e.target.closest("i"); if (!s) return; stars = +s.dataset.s; paint(); });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = form.elements, a = byKey[f.app.value];
      const who = [f.name.value.trim(), f.business.value.trim(), f.town.value.trim()].filter(Boolean).join(", ");
      const text = `⭐ Review for ${a.name} — ${"★".repeat(stars)}${"☆".repeat(5 - stars)} (${stars}/5)\n\n"${f.text.value.trim()}"\n\n— ${who}`;
      form.querySelector(".rv-fields").hidden = true; form.querySelector(".rv-sent").hidden = false;
      if (REVIEW_KEY) {
        try {
          await fetch("https://api.web3forms.com/submit", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ access_key: REVIEW_KEY, subject: `New review: ${a.name} ${stars}/5`, from_name: "Haven Nation website", app: a.name, stars, review: f.text.value.trim(), name: f.name.value.trim(), business: f.business.value.trim(), town: f.town.value.trim() }) });
        } catch { window.open(wa(text), "_blank", "noopener"); }
      } else {
        setTimeout(() => window.open(wa(text), "_blank", "noopener"), 1200);
      }
      form.reset();
    });
    dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest("[data-close]")) dlg.close(); });
    // QR codes: ?review opens the review form (?review=tillhaven picks that app).
    const q = new URLSearchParams(location.search);
    if (q.has("review")) {
      const key = byKey[q.get("review")] ? q.get("review") : "";
      $("#reviews")?.scrollIntoView();
      setTimeout(() => openReview(key), 400);
    }
  }

  /* ---------- phones: the apps are for Windows, so offer to send the link instead ---------- */
  const ua = navigator.userAgent;
  const isPhone = new URLSearchParams(location.search).has("phone") || /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || !/Windows|Macintosh|X11|CrOS/.test(ua);
  const lead = $("#leadDialog"), lf = $("#leadForm");
  if (isPhone && lead) {
    document.documentElement.classList.add("is-phone");
    let leadApp = APPS[0];
    document.addEventListener("click", (e) => {
      const a = e.target.closest('a.dl[data-kind="exe"]'); if (!a) return;
      e.preventDefault(); leadApp = byKey[a.dataset.dl] || APPS[0];
      lead.style.setProperty("--c4", leadApp.c[1]);
      $("#leadIcon").src = `/assets/icons/${leadApp.key}.png`;
      lead.querySelectorAll("[data-appname]").forEach((x) => (x.textContent = leadApp.name));
      lf.querySelector(".lead-fields").hidden = false; lf.querySelector(".lead-done").hidden = true;
      lead.showModal();
    }, true);
    lf.addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = lf.elements, phone = f.phone.value.trim(), name = f.name.value.trim();
      lf.querySelector(".lead-fields").hidden = true; lf.querySelector(".lead-done").hidden = false;
      $("#leadWa").href = wa(`Hello Haven Nation, please send me the ${leadApp.name} download link.`);
      const msg = `Send the ${leadApp.name} download link to ${name || "a visitor"} on WhatsApp: ${phone}`;
      try {
        if (!REVIEW_KEY) throw 0;
        await fetch("https://api.web3forms.com/submit", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ access_key: REVIEW_KEY, subject: `New lead: ${leadApp.name} — ${phone}`, from_name: "Haven Nation website", message: msg, app: leadApp.name, whatsapp: phone, name, business: f.business.value.trim(), page: location.href }) });
      } catch { window.open(wa(msg), "_blank", "noopener"); }
      lf.reset();
    });
    lead.addEventListener("click", (e) => { if (e.target === lead || e.target.closest("[data-close]")) lead.close(); });
    $("#leadCopy").addEventListener("click", async (e) => {
      const link = `${location.origin}${location.pathname}?app=${leadApp.key}`;
      try { await navigator.clipboard.writeText(link); e.currentTarget.textContent = "Link copied ✓"; } catch { prompt("Copy this link:", link); }
    });
  }

  /* ---------- chat helper ---------- */
  const chat = $("#chat"), body = $("#chatBody"), input = $("#chatInput");
  if (!chat) return;
  const bubble = (html, who = "bot") => { const d = document.createElement("div"); d.className = `msg ${who}`; d.innerHTML = html; body.appendChild(d); body.scrollTop = body.scrollHeight; return d; };
  const typing = (fn, ms = 650) => { const t = bubble('<span class="dots"><i></i><i></i><i></i></span>', "bot typing"); setTimeout(() => { t.remove(); fn(); }, ms); };
  const chips = (items) => { const d = document.createElement("div"); d.className = "chips"; d.innerHTML = items.map(([k, l]) => `<button data-q="${k}">${esc(l)}</button>`).join(""); body.appendChild(d); body.scrollTop = body.scrollHeight; };
  const MENU = [["which", "Which app is for my business?"], ["price", "How much does it cost?"], ["offline", "Does it work without internet?"], ["demo", "I want a demo"], ["human", "Talk to a person"]];
  const appLine = (a) => `<a class="chat-app" href="/${a.key}/" style="--c4:${a.c[1]}"><img src="/assets/icons/${a.key}.png" alt=""><span><b>${esc(a.name)}</b>${esc(a.for)}</span></a>`;
  /* live chat (Tawk.to): its own bubble stays hidden; our chat opens it when someone is online */
  const TAWK = "https://embed.tawk.to/6b3277bec92a9543c8894f92/1kaui7gl3";
  window.Tawk_API = window.Tawk_API || {}; window.Tawk_LoadStart = new Date();
  const T = window.Tawk_API;
  const live = () => { try { return T.getStatus && T.getStatus() === "online"; } catch { return false; } };
  const status = $("#chat .chat-head span");
  const showStatus = () => { if (status) status.innerHTML = live() ? '<i class="live"></i>Online now: chat with us live' : '<i class="live"></i>We reply on WhatsApp'; };
  T.onLoad = () => { try { T.hideWidget(); } catch {} showStatus(); };
  T.onStatusChange = showStatus;
  T.onChatMinimized = () => { try { T.hideWidget(); } catch {} };
  let tawkAsked = false;
  function loadTawk() {
    if (tawkAsked) return; tawkAsked = true;
    const s1 = document.createElement("script"); s1.async = true; s1.src = TAWK; s1.charset = "UTF-8"; s1.setAttribute("crossorigin", "*");
    document.head.appendChild(s1);
  }
  if (document.readyState === "complete") setTimeout(loadTawk, 2500); else addEventListener("load", () => setTimeout(loadTawk, 2500));
  function openLive() {
    toggle(false);
    try { T.showWidget(); T.maximize(); } catch { window.open(wa("Hello Haven Nation!"), "_blank", "noopener"); }
  }
  const liveBtn = '<button class="chat-wa chat-live" type="button" data-live>Chat live now</button>';
  const ANS = {
    which: () => { bubble("Here's the app for each kind of business. Tap one to see it and download it:"); bubble(APPS.map(appLine).join(""), "bot apps"); },
    price: () => bubble("Every app is <b>free for 21 days</b> with all features on, no card needed. After that you choose a plan: by the month, 6 months, a year or for life. Prices depend on the app and the size of your business, so tell us about yours and we'll give you the exact price."),
    offline: () => bubble("Yes. Everything runs on your own computer, so you keep selling when the internet or power goes off. The internet is only needed for extras like WhatsApp messages and backups."),
    demo: () => bubble(`Happy to show you! We can set your app up with your own products. <a class="chat-wa" href="${wa("Hello Haven Nation, I'd like a demo.")}" target="_blank" rel="noopener">Book a demo on WhatsApp</a>`),
    human: () => live() ? bubble(`We're online right now. Tap to chat with a real person here, or use WhatsApp. ${liveBtn}<a class="chat-wa" href="${wa("Hello Haven Nation!")}" target="_blank" rel="noopener">WhatsApp us</a>`) : bubble(`A real person will help you on WhatsApp or by phone. <a class="chat-wa" href="${wa("Hello Haven Nation!")}" target="_blank" rel="noopener">WhatsApp us</a><a class="chat-wa chat-call" href="tel:+256706929812">Call us</a>`),
  };
  let started = false;
  function start() {
    if (started) return; started = true;
    typing(() => { bubble("Hello 👋 Welcome to <b>Haven Nation</b>."); typing(() => { bubble("What would you like to know?"); chips(MENU); }, 500); }, 400);
  }
  function ask(k, label) {
    bubble(esc(label), "me");
    typing(() => { ANS[k](); chips(MENU.filter(([x]) => x !== k)); });
  }
  const toggle = (open) => { if (open) loadTawk(); chat.classList.toggle("open", open); $("#chatBtn").setAttribute("aria-expanded", open); if (open) { start(); setTimeout(() => input.focus({ preventScroll: true }), 300); } };
  $("#chatBtn").addEventListener("click", () => toggle(!chat.classList.contains("open")));
  $("#chatClose").addEventListener("click", () => toggle(false));
  body.addEventListener("click", (e) => { const b = e.target.closest("[data-q]"); if (!b) return; b.parentElement.remove(); ask(b.dataset.q, b.textContent); });
  body.addEventListener("click", (e) => { if (e.target.closest("[data-live]")) openLive(); });
  body.addEventListener("click", (e) => { if (e.target.closest(".chat-app") && innerWidth < 640) toggle(false); });
  $("#chatForm").addEventListener("submit", (e) => {
    e.preventDefault(); const t = input.value.trim(); if (!t) return;
    bubble(esc(t), "me"); input.value = "";
    typing(() => live()
      ? bubble(`Good question! Someone from our team is online now. Tap to chat live and ask them, or send it on WhatsApp. ${liveBtn}<a class="chat-wa" href="${wa(t)}" target="_blank" rel="noopener">Send on WhatsApp</a>`)
      : bubble(`Thanks! Tap below to send this to our team on WhatsApp, we'll answer you there. <a class="chat-wa" href="${wa(t)}" target="_blank" rel="noopener">Send on WhatsApp</a>`));
  });
  setTimeout(() => { if (!started) chat.classList.add("nudge"); }, 9000);
})();
