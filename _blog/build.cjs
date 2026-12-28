// Builds the website for Vercel: copies the site into dist/, turns blog/posts/*.md into pages
// (havennation.app/blog/...), an RSS feed, and adds the articles to the sitemap.
// Run by Vercel on every deploy (vercel.json buildCommand). No packages needed.
//   node _blog/build.cjs        (output: dist/)
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "dist");
const SITE = "https://havennation.app/";
const SKIP = new Set(["dist", "_blog", ".git", ".github", "node_modules", ".vercel"]);

const APPS = {
  tillhaven: "Tillhaven", pharmhaven: "Pharmhaven", carehaven: "Carehaven", marthaven: "Marthaven", stylehaven: "Stylehaven",
  glowhaven: "Glowhaven", salonhaven: "Salonhaven", partshaven: "Partshaven", makehaven: "Makehaven", farmhaven: "Farmhaven", counthaven: "Count Haven",
};
const APP_FOR = {
  tillhaven: "restaurants & cafés", pharmhaven: "pharmacies & drug shops", carehaven: "clinics & hospitals", marthaven: "supermarkets & shops",
  stylehaven: "clothing, shoe & watch shops", glowhaven: "perfume & cosmetics shops", salonhaven: "salons, barbers & spas", partshaven: "auto spare parts shops",
  makehaven: "small factories", farmhaven: "farms", counthaven: "counting livestock",
};

// Default cover picture for each app (real screenshots on the site).
const COVER = {
  tillhaven: "/assets/shots/app/tillhaven-sell.jpg", pharmhaven: "/assets/shots/app/pharmhaven-sell.jpg", carehaven: "/assets/shots/app/carehaven-today.jpg",
  marthaven: "/assets/shots/app/marthaven-sell.jpg", stylehaven: "/assets/shots/app/stylehaven-sell.jpg", glowhaven: "/assets/shots/app/glowhaven-sell.jpg",
  salonhaven: "/assets/shots/app/salonhaven-book.jpg", partshaven: "/assets/shots/app/partshaven-sell.jpg", makehaven: "/assets/shots/app/makehaven-production.jpg",
  farmhaven: "/assets/shots/app/farmhaven-farm.jpg", counthaven: "/assets/shots/app/counthaven-gate.jpg",
};
function imgSize(src) {
  try {
    const b = fs.readFileSync(path.join(ROOT, src));
    if (b.toString("ascii", 0, 4) === "RIFF") {
      const t = b.toString("ascii", 12, 16);
      if (t === "VP8X") return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
      if (t === "VP8 ") return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
      if (t === "VP8L") { const n = b.readUInt32LE(21); return [1 + (n & 0x3fff), 1 + ((n >> 14) & 0x3fff)]; }
    }
    if (b[0] === 0x89) return [b.readUInt32BE(16), b.readUInt32BE(20)];
    if (b[0] === 0xff) { let i = 2; while (i < b.length) { const m = b[i + 1], l = b.readUInt16BE(i + 2); if (m >= 0xc0 && m <= 0xc3) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + l; } }
  } catch {}
  return null;
}
const wh = (src) => { const d = imgSize(src); return d ? ` width="${d[0]}" height="${d[1]}"` : ""; };
const imgExists = (src) => /^\/(assets|blog\/images)\//.test(src) && fs.existsSync(path.join(ROOT, src));
const small = (src) => { const sm = src.replace(/\.(jpg|jpeg|png|webp)$/i, "-sm.webp"); return fs.existsSync(path.join(ROOT, sm)) ? sm : src; };

// ---------- copy the site ----------
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(ROOT)) {
  if (SKIP.has(f) || f.startsWith(".")) continue;
  fs.cpSync(path.join(ROOT, f), path.join(OUT, f), { recursive: true, filter: (src) => !src.includes(path.join("blog", "posts")) });
}

// ---------- read the articles ----------
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function frontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!m) throw new Error("missing --- front matter ---");
  const meta = {};
  for (const line of m[1].split(/\r?\n/)) {
    const k = line.match(/^([a-zA-Z]+):\s*(.*)$/);
    if (!k) continue;
    let v = k[2].trim();
    if (/^\[.*\]$/.test(v)) v = v.slice(1, -1).split(",").map((x) => x.trim().replace(/^["']|["']$/g, "")).filter(Boolean);
    else v = v.replace(/^["']|["']$/g, "");
    meta[k[1]] = v;
  }
  return { meta, body: m[2] };
}
// Small Markdown: headings, paragraphs, lists, quotes, tables, bold/italic, links, code.
function inline(s) {
  return esc(s)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>")
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => {
      const ext = /^https?:/.test(u) && !u.startsWith(SITE);
      return `<a href="${u.replace(/&amp;/g, "&")}"${ext ? ' target="_blank" rel="noopener"' : ""}>${t}</a>`;
    });
}
function markdown(md) {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const out = [];
  const toc = [];
  let i = 0;
  const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if ((m = l.match(/^(#{2,4})\s+(.*)$/))) {
      const id = slug(m[2]);
      if (m[1].length === 2) toc.push([id, m[2].replace(/^\d+[.)]\s+/, "")]);
      out.push(`<h${m[1].length} id="${id}">${inline(m[2])}</h${m[1].length}>`); i++; continue;
    }
    if ((m = l.match(/^!\[([^\]]*)\]\((\S+?)(?:\s+"([^"]*)")?\)\s*$/))) {
      if (!imgExists(m[2])) throw new Error("picture not found: " + m[2] + " (use a file under /assets/ or /blog/images/)");
      if (!m[1].trim()) throw new Error("picture needs a description in the [ ]: " + m[2]);
      out.push(`<figure class="bl-fig"><img src="${m[2]}"${wh(m[2])} alt="${esc(m[1])}" loading="lazy" decoding="async">${m[3] ? `<figcaption>${inline(m[3])}</figcaption>` : ""}</figure>`);
      i++; continue;
    }
    if (/^\s*[-*]\s+/.test(l)) {
      const items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*[-*]\s+/, ""));
      out.push(`<ul>${items.map((x) => `<li>${inline(x)}</li>`).join("")}</ul>`); continue;
    }
    if (/^\s*\d+[.)]\s+/.test(l)) {
      const items = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*\d+[.)]\s+/, ""));
      out.push(`<ol>${items.map((x) => `<li>${inline(x)}</li>`).join("")}</ol>`); continue;
    }
    if (/^>\s?/.test(l)) {
      const q = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, ""));
      out.push(`<blockquote><p>${inline(q.join(" "))}</p></blockquote>`); continue;
    }
    if (/^\|/.test(l)) {
      const rows = [];
      while (i < lines.length && /^\|/.test(lines[i])) rows.push(lines[i++]);
      const cells = (r) => r.replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      const head = cells(rows[0]);
      const body = rows.slice(rows[1] && /^\|?\s*:?-/.test(rows[1]) ? 2 : 1);
      out.push(`<div class="bl-table"><table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join("")}</tr></thead><tbody>${body.map((r) => `<tr>${cells(r).map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
      continue;
    }
    const p = [];
    while (i < lines.length && lines[i].trim() && !/^(#{2,4}\s|\s*[-*]\s|\s*\d+[.)]\s|>|\||!\[)/.test(lines[i])) p.push(lines[i++]);
    out.push(`<p>${inline(p.join(" "))}</p>`);
  }
  return { html: out.join("\n"), toc };
}

const POSTS = path.join(ROOT, "blog", "posts");
const today = new Date().toISOString().slice(0, 10);
const posts = (fs.existsSync(POSTS) ? fs.readdirSync(POSTS) : [])
  .filter((f) => f.endsWith(".md"))
  .map((f) => {
    const { meta, body } = frontmatter(fs.readFileSync(path.join(POSTS, f), "utf8"));
    for (const k of ["title", "description", "date"]) if (!meta[k]) throw new Error(`${f}: missing ${k}`);
    const slug = meta.slug || f.replace(/^\d{4}-\d{2}-\d{2}-/, "").replace(/\.md$/, "");
    const words = body.split(/\s+/).filter(Boolean).length;
    const apps0 = [].concat(meta.apps || []).filter((a) => APPS[a]);
    if (meta.image && !imgExists(meta.image)) throw new Error(`${f}: cover picture not found: ${meta.image}`);
    const image = meta.image || COVER[apps0[0]] || COVER.tillhaven;
    const imageAlt = meta.imageAlt || (meta.image ? meta.title : `${APPS[apps0[0]] || "Tillhaven"} screen`);
    return { ...meta, image, imageAlt, slug, apps: [].concat(meta.apps || []).filter((a) => APPS[a]), tags: [].concat(meta.tags || []), body, words, mins: Math.max(2, Math.round(words / 200)) };
  })
  .filter((p) => p.draft !== "true" && p.date <= today)
  .sort((a, b) => (a.date < b.date ? 1 : -1));
const seen = new Set();
for (const p of posts) { if (seen.has(p.slug)) throw new Error("two articles share the address " + p.slug); seen.add(p.slug); }

// ---------- page parts ----------
const globe = (() => {
  try { return fs.readFileSync(path.join(OUT, "tillhaven", "index.html"), "utf8").match(/<symbol id="globe-mini"[\s\S]*?<\/symbol>/)[0]; } catch { return ""; }
})();
const v = Date.now().toString(36);
const longDate = (d) => new Date(d + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
function shell({ title, desc, url, up, body, ld, ogType = "website", og = "/assets/shots/app/tillhaven-sell.jpg", ogAlt = "Haven Nation", extraHead = "" }) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <link rel="canonical" href="${url}">
  <meta name="theme-color" content="#ffffff">
  <meta property="og:type" content="${ogType}">
  <meta property="og:site_name" content="Haven Nation">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${SITE}${og.slice(1)}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="alternate" type="application/rss+xml" title="Haven Nation blog" href="${SITE}blog/feed.xml">
  <meta property="og:locale" content="en_GB">
  <meta property="og:image:alt" content="${esc(ogAlt)}">
${extraHead}  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(desc)}">
  <meta name="twitter:image" content="${SITE}${og.slice(1)}">
  <link rel="icon" href="/favicon.ico" sizes="48x48">
  <link rel="icon" href="/assets/brand/icon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/assets/brand/apple-touch-icon.png">
  <link rel="manifest" href="/assets/brand/site.webmanifest">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800&family=Outfit:wght@800&family=Manrope:wght@400;500;600;700;800&display=swap">
  <link rel="stylesheet" href="${up}assets/css/site.css?v=${v}">
  <link rel="stylesheet" href="${up}assets/css/app.css?v=${v}">
  <link rel="stylesheet" href="${up}assets/css/blog.css?v=${v}">
  <script type="application/ld+json">${JSON.stringify(ld)}</script>
  <script>if(location.hostname==="havennation.app"){(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y)})(window,document,"clarity","script","zxsu62qnic")}</script>
  <script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};</script>
  <script defer src="/_vercel/insights/script.js"></script>
</head>
<body class="app-page blog-page">
  <header class="ap-nav">
    <div class="wrap ap-nav-in">
      <a class="brand" href="${up}" aria-label="Haven Nation home">
        <svg class="brand-globe" viewBox="0 0 64 64" aria-hidden="true"><use href="#globe-mini"/></svg>
        <span class="brand-text"><b class="hn-gold"><span class="cap">H</span>aven</b><b class="bn"><span class="cap">N</span>ation</b></span>
      </a>
      <nav class="crumbs" aria-label="Breadcrumb"><a href="${up}#apps">Apps</a><span>›</span><a href="${up}blog/">Blog</a></nav>
      <a class="btn btn-gold btn-sm" href="${up}#apps">Try free 21 days</a>
    </div>
  </header>
  <main>
${body}
  </main>
  <footer class="bl-foot">
    <div class="wrap">
      <p><b>Haven Nation</b>: offline business software for East Africa. 11 apps, 21 days free.</p>
      <p class="bl-apps">${Object.entries(APPS).map(([k, n]) => `<a href="${up}${k}/">${n}</a>`).join(" · ")}</p>
      <p class="bl-small"><a href="${up}blog/">Blog</a> · <a href="${up}blog/feed.xml">RSS</a> · © ${new Date().getFullYear()} Haven Nation</p>
    </div>
  </footer>
  <svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${globe}</defs></svg>
</body>
</html>
`;
}
const card = (p, up) => `<a class="bl-card" href="${up}blog/${p.slug}/">
  <span class="bl-thumb"><img src="${up}${small(p.image).slice(1)}"${wh(small(p.image))} alt="${esc(p.imageAlt)}" loading="lazy" decoding="async"></span>
  <span class="bl-meta">${longDate(p.date)} · ${p.mins} min read</span>
  <h2>${esc(p.title)}</h2>
  <p>${esc(p.description)}</p>
  ${p.apps.length ? `<span class="bl-tags">${p.apps.map((a) => `<i>${APPS[a]}</i>`).join("")}</span>` : ""}
</a>`;

// ---------- blog index ----------
fs.mkdirSync(path.join(OUT, "blog"), { recursive: true });
fs.writeFileSync(path.join(OUT, "blog", "index.html"), shell({
  title: "Blog: running a business in East Africa | Haven Nation",
  desc: "Practical guides for restaurants, pharmacies, clinics, shops, salons, factories and farms in Uganda, Kenya, Tanzania and Rwanda: stock, cash, tax, staff and software.",
  url: `${SITE}blog/`,
  up: "../",
  ld: { "@context": "https://schema.org", "@type": "Blog", name: "Haven Nation blog", url: `${SITE}blog/`, publisher: { "@type": "Organization", name: "Haven Nation", url: SITE },
    blogPost: posts.slice(0, 20).map((p) => ({ "@type": "BlogPosting", headline: p.title, url: `${SITE}blog/${p.slug}/`, datePublished: p.date })) },
  body: `    <section class="wrap bl-head">
      <p class="bl-kicker">The Haven Nation blog</p>
      <h1>Run your business better</h1>
      <p>Practical guides for restaurants, pharmacies, clinics, shops, salons, factories and farms in East Africa: stock, cash, tax, staff and the tools that help.</p>
    </section>
    <section class="wrap bl-list">
      ${posts.length ? posts.map((p) => card(p, "../")).join("\n      ") : "<p>The first articles are coming soon.</p>"}
    </section>`,
}));

// ---------- articles ----------
for (const p of posts) {
  const { html, toc } = markdown(p.body);
  const url = `${SITE}blog/${p.slug}/`;
  const related = posts.filter((q) => q !== p && (q.apps.some((a) => p.apps.includes(a)) || q.tags.some((t) => p.tags.includes(t)))).slice(0, 3);
  const more = related.length ? related : posts.filter((q) => q !== p).slice(0, 3);
  const appBox = p.apps.length
    ? `<aside class="bl-apps-box"><h2>Made for this</h2>${p.apps.map((a) => `<a href="../../${a}/"><img src="../../assets/icons/${a}.png" alt="" width="44" height="44" loading="lazy"><span><b>${APPS[a]}</b><small>Software for ${APP_FOR[a]}. Works offline, 21 days free.</small></span></a>`).join("")}</aside>`
    : "";
  fs.mkdirSync(path.join(OUT, "blog", p.slug), { recursive: true });
  fs.writeFileSync(path.join(OUT, "blog", p.slug, "index.html"), shell({
    title: `${p.title} | Haven Nation`,
    desc: p.description,
    url,
    up: "../../",
    ogType: "article",
    og: p.image,
    ogAlt: p.imageAlt,
    extraHead: `  <meta property="article:published_time" content="${p.date}">\n  <meta property="article:modified_time" content="${p.updated || p.date}">\n${p.tags.map((t) => `  <meta property="article:tag" content="${esc(t)}">\n`).join("")}`,
    ld: [
      { "@context": "https://schema.org", "@type": "BlogPosting", headline: p.title, description: p.description, image: SITE + p.image.slice(1), datePublished: p.date, dateModified: p.updated || p.date,
        url, mainEntityOfPage: url, inLanguage: "en", wordCount: p.words, keywords: p.tags.join(", "),
        author: { "@type": "Organization", name: "Haven Nation", url: SITE }, publisher: { "@type": "Organization", name: "Haven Nation", url: SITE, logo: { "@type": "ImageObject", url: `${SITE}assets/icons/tillhaven.png` } } },
      { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Haven Nation", item: SITE }, { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE}blog/` }, { "@type": "ListItem", position: 3, name: p.title, item: url }] },
    ],
    body: `    <article class="wrap bl-article">
      <p class="bl-meta"><a href="../">Blog</a> · ${longDate(p.date)} · ${p.mins} min read</p>
      <h1>${esc(p.title)}</h1>
      <p class="bl-lead">${esc(p.description)}</p>
      <figure class="bl-hero"><img src="../..${p.image}"${wh(p.image)} alt="${esc(p.imageAlt)}" fetchpriority="high"></figure>
      ${toc.length > 2 ? `<nav class="bl-toc" aria-label="In this article"><b>In this article</b><ol>${toc.map(([id, t]) => `<li><a href="#${id}">${esc(t)}</a></li>`).join("")}</ol></nav>` : ""}
      <div class="bl-body">
${html}
      </div>
      ${appBox}
      <div class="bl-cta">
        <h2>Try it in your own business</h2>
        <p>Haven Nation apps work offline on your own computer. Every app is free for 21 days with all features on, and we help you set it up.</p>
        <a class="btn btn-gold" href="../../#apps">See the 11 apps</a>
      </div>
    </article>
    ${more.length ? `<section class="wrap bl-list bl-more"><h2>Keep reading</h2>${more.map((q) => card(q, "../../")).join("\n")}</section>` : ""}`,
  }));
}

// ---------- RSS + sitemap ----------
const rssDate = (d) => new Date(d + "T08:00:00Z").toUTCString();
fs.writeFileSync(path.join(OUT, "blog", "feed.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>Haven Nation blog</title><link>${SITE}blog/</link><description>Practical guides for running a business in East Africa.</description><language>en</language>
${posts.slice(0, 30).map((p) => `<item><title>${esc(p.title)}</title><link>${SITE}blog/${p.slug}/</link><guid>${SITE}blog/${p.slug}/</guid><pubDate>${rssDate(p.date)}</pubDate><description>${esc(p.description)}</description></item>`).join("\n")}
</channel></rss>
`);
const smFile = path.join(OUT, "sitemap.xml");
let sm = fs.existsSync(smFile) ? fs.readFileSync(smFile, "utf8") : '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n</urlset>\n';
const extra = [`  <url><loc>${SITE}blog/</loc><lastmod>${posts[0]?.date || today}</lastmod><changefreq>weekly</changefreq></url>`]
  .concat(posts.map((p) => `  <url><loc>${SITE}blog/${p.slug}/</loc><lastmod>${p.updated || p.date}</lastmod><image:image><image:loc>${SITE}${p.image.slice(1)}</image:loc></image:image></url>`));
sm = sm.replace(/<\/urlset>\s*$/, extra.join("\n") + "\n</urlset>\n");
fs.writeFileSync(smFile, sm);
// ---------- whole-site SEO pass ----------
const BRAND_ICONS = '<link rel="icon" href="/favicon.ico" sizes="48x48">\n  <link rel="icon" href="/assets/brand/icon.svg" type="image/svg+xml">\n  <link rel="apple-touch-icon" href="/assets/brand/apple-touch-icon.png">\n  <link rel="manifest" href="/assets/brand/site.webmanifest">';
if (fs.existsSync(path.join(OUT, "assets/brand/favicon.ico"))) fs.copyFileSync(path.join(OUT, "assets/brand/favicon.ico"), path.join(OUT, "favicon.ico"));
const guideCards = (list, up) => list.map((q) => card(q, up)).join("\n");
const guidesCss = (up) => `<link rel="stylesheet" href="${up}assets/css/blog.css?v=${v}">\n</head>`;
// home page
{
  const f = path.join(OUT, "index.html");
  let h = fs.readFileSync(f, "utf8");
  h = h.replace(/<link rel="icon" href="data:image\/svg\+xml[^>]*>/, BRAND_ICONS);
  h = h.replace(/("@type":"Organization","name":"Haven Nation","url":"https:\/\/havennation\.app\/")/, `$1,"logo":"${SITE}assets/brand/icon-512.png","image":"${SITE}assets/brand/icon-512.png","description":"Offline business software for restaurants, pharmacies, clinics, shops, salons, factories and farms in East Africa."`);
  if (!h.includes('"@type":"WebSite"')) h = h.replace("</head>", `  <script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "WebSite", name: "Haven Nation", alternateName: "HavenNation", url: SITE, inLanguage: "en" })}</script>\n</head>`);
  if (posts.length) {
    h = h.replace("</head>", guidesCss(""));
    h = h.replace('<footer class="foot">', `<section class="wrap bl-home" aria-labelledby="guides">
    <div class="bl-home-head"><h2 id="guides">Guides for running your business</h2><a href="blog/">All guides →</a></div>
    <div class="bl-list">${guideCards(posts.slice(0, 3), "")}</div>
  </section>
  <footer class="foot">`);
  }
  fs.writeFileSync(f, h);
}
// app pages: related guides
for (const key of Object.keys(APPS)) {
  const f = path.join(OUT, key, "index.html");
  if (!fs.existsSync(f)) continue;
  let h = fs.readFileSync(f, "utf8");
  const rel = posts.filter((q) => q.apps.includes(key)).slice(0, 3);
  if (rel.length) {
    h = h.replace("</head>", guidesCss("../"));
    h = h.replace('<section class="ap-cta wrap" id="download">', `<section class="wrap bl-home" aria-labelledby="guides">
      <div class="bl-home-head"><h2 id="guides">Guides for ${APP_FOR[key]}</h2><a href="../blog/">All guides →</a></div>
      <div class="bl-list">${guideCards(rel, "../")}</div>
    </section>

    <section class="ap-cta wrap" id="download">`);
  }
  fs.writeFileSync(f, h);
}
// chat button + review form + phone download helper on every page (taken from the home page)
const homeHtml = fs.readFileSync(path.join(OUT, "index.html"), "utf8");
const wStart = homeHtml.indexOf('<dialog class="rv-dialog" id="rvDialog">');
const wEnd = homeHtml.indexOf('<script src="assets/js/apps.js');
const extrasV = (homeHtml.match(/extras\.js\?v=(\w+)/) || [])[1] || v;
const WIDGETS = wStart > 0 && wEnd > wStart
  ? homeHtml.slice(wStart, wEnd).replace(/src="assets\//g, 'src="/assets/') +
    `<script src="/assets/js/apps.js?v=${v}"></script>\n  <script src="/assets/js/reviews.js?v=${v}"></script>\n  <script src="/assets/js/extras.js?v=${extrasV}"></script>\n`
  : "";
function addWidgets(file) {
  let h = fs.readFileSync(file, "utf8");
  if (!WIDGETS || h.includes('id="chat"')) return;
  fs.writeFileSync(file, h.replace("</body>", "  " + WIDGETS + "</body>"));
}
for (const key of Object.keys(APPS)) {
  const f = path.join(OUT, key, "index.html");
  if (!fs.existsSync(f)) continue;
  let h = fs.readFileSync(f, "utf8");
  h = h.replace('<section class="ap-cta wrap" id="download">', `<section class="wrap ap-reviews" id="reviews" aria-labelledby="rvh"><h2 id="rvh">${APPS[key]} reviews</h2><div data-app-reviews="${key}"></div></section>

    <section class="ap-cta wrap" id="download">`);
  fs.writeFileSync(f, h);
  addWidgets(f);
}
const walkBlog = (d) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) { if (f !== "images") walkBlog(p); } else if (f === "index.html") addWidgets(p); } };
walkBlog(path.join(OUT, "blog"));

// friendly 404 page
fs.writeFileSync(path.join(OUT, "404.html"), shell({
  title: "Page not found | Haven Nation", desc: "This page does not exist. See the Haven Nation apps and guides.", url: SITE, up: "/",
  ld: { "@context": "https://schema.org", "@type": "WebPage", name: "Page not found" },
  body: `    <section class="wrap bl-head"><p class="bl-kicker">Page not found</p><h1>This page is not here</h1><p>It may have moved. Try one of these:</p>
      <p style="margin-top:22px;display:flex;gap:12px;justify-content:center;flex-wrap:wrap"><a class="btn btn-gold" href="/#apps">See the 11 apps</a><a class="btn" href="/blog/">Read the guides</a></p></section>
    ${posts.length ? `<section class="wrap bl-list">${guideCards(posts.slice(0, 3), "/")}</section>` : ""}`,
}).replace('<link rel="canonical" href="' + SITE + '">', '<meta name="robots" content="noindex">'));
addWidgets(path.join(OUT, "404.html"));

console.log(`site copied to dist/; blog: ${posts.length} article(s)`);
