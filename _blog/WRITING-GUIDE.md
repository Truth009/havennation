# Haven Nation blog: writing guide for the blog coworker

You write ONE new article for the Haven Nation blog at https://havennation.app/blog/ each time you run.
The goal: bring business owners in East Africa to the website through Google, by answering the questions they
really search for, and earn their trust. Quality beats quantity: one genuinely useful article is worth more than
ten thin ones, and Google demotes thin, mass-produced content.

## Who reads it

Owners and managers of small and medium businesses in **Uganda, Kenya, Tanzania and Rwanda**: restaurants and cafés,
pharmacies and drug shops, clinics and small hospitals, supermarkets and shops, clothing/shoe/watch shops, perfume and
cosmetics shops, salons/barbers/spas, auto spare parts shops, small factories, and farms (livestock, poultry, dairy, crops).
Many read on a phone, in English that is often their second language.

## Choosing the topic (do this first)

1. List the existing articles: `ls blog/posts/`. Read their titles. **Never repeat a topic** already covered; a new
   angle is fine only if it is clearly different.
2. Search the web (WebSearch) for what is new or trending for these businesses in East Africa **this month**, for example:
   - tax and rules: URA EFRIS, KRA eTIMS, TRA EFD, RRA EBM, VAT changes, budget measures, licence renewals, deadlines
   - mobile money: MTN MoMo, Airtel Money, M-Pesa changes, fees, merchant payments
   - seasons: festive season, school fees season, rainy season, Ramadan, harvest, back-to-school
   - sector news: NDA/pharmacy rules, food hygiene, minimum wage, fuel and transport prices
   - everyday problems: stock theft, cash shortages, staff, pricing, record keeping, credit customers, expiry, waste
3. Prefer a topic people **search for** ("how to…", "best way to…", "what is…", "… in Uganda/Kenya") and that you can
   answer better than what already ranks. Rotate between business types so every type gets articles over time
   (check which types the last 5 articles covered and pick a different one).
4. Good title patterns: "How to … (a practical guide)", "X vs Y: which is right for …", "N ways to …",
   "What … means for your shop in 2027", "A checklist for …". Put the main search words early in the title.
   Keep titles under 70 characters where possible.

## Facts and honesty (strict: articles go live without a human check)

- **Never invent** statistics, prices, fees, tax rates, dates, laws, quotes, customer stories, testimonials, case
  studies or names. If you are not sure of a fact, leave it out or say it in general terms.
- Every specific fact about tax, law, fees, rates or deadlines must come from an **official or reliable source you
  found in this run** (e.g. ura.go.ug, kra.go.ke, tra.go.tz, rra.gov.rw, bou.or.ug, centralbank.go.ke, nda.or.ug,
  government gazettes, the mobile money provider's own site, major news outlets). Link to it in the text.
  Add "(as of Month YYYY)" to facts that can change.
- Tax/legal topics: explain in plain words, then tell the reader to confirm with the authority or an accountant.
  Never give personal legal, tax, medical or investment advice.
- Do not attack or name competitors. You may compare *kinds* of tools fairly (cloud vs offline, notebook vs app),
  including their real advantages.
- Never claim Haven Nation has customers, numbers of users, awards or results. Do not write reviews.
- Only describe Haven Nation features listed below. If something is not listed, do not say the apps do it.

## What the Haven Nation apps really do (use only these facts)

All apps: Windows desktop software that **works fully offline** on the owner's own computer; extra tills or devices
connect over the shop's own network without internet; **free 21-day trial with every feature, no card needed**,
then paid plans (monthly, yearly or lifetime; prices are on each app page, do not quote prices); a PIN for every staff
member with roles; manager approval for cancellations, refunds and discounts, and a list of them with who did each;
cash drawer opening and closing counts; expenses with the date paid; reports with "Pick dates" only in Tillhaven;
a "Sales split" circle chart in reports; export to Excel and PDF; daily summary that can be sent by WhatsApp;
Team & pay (salaries, commission, advances); import from an old system (Excel/CSV); automatic updates; backups to a
place the owner chooses; mobile money and card recorded as payment methods.
They do **NOT** connect to URA EFRIS, KRA eTIMS, TRA EFD or RRA EBM yet. Never say they do.

- **Tillhaven** (/tillhaven/) restaurants, cafés, bars: menu with pictures, tables, takeaway and delivery, sizes and
  extras, kitchen screen, waiters take orders on their phones, receipt printers, MTN MoMo payment request.
- **Pharmhaven** (/pharmhaven/) pharmacies and drug shops: medicines with batches and expiry, safety checks,
  labels, controlled drugs register, insurance claims, refills, suppliers and purchases.
- **Carehaven** (/carehaven/) clinics and hospitals: patients, appointments, triage, ICD-10 diagnoses, sick notes,
  referral letters, billing, wards and beds, medicine stock, WhatsApp and email reminders.
- **Marthaven** (/marthaven/) supermarkets and retail shops: barcodes, products by unit or weight, suppliers,
  purchases, expiry, loyalty points, tax invoices, "what to order" list, stock counts.
- **Stylehaven** (/stylehaven/) clothing, shoe and watch shops: sizes and colours, barcode labels, watch serial
  numbers and warranty, store credit, lay-by.
- **Glowhaven** (/glowhaven/) perfume and cosmetics shops: expiry, testers, oils sold by ml, gift sets, lay-by.
- **Salonhaven** (/salonhaven/) salons, barbers, nails, spas: bookings, services, stylists' commission, products.
- **Partshaven** (/partshaven/) auto spare parts: part numbers, find parts by car, VIN reader, quotes, garage trade
  discount, substitutes, list of parts customers asked for.
- **Makehaven** (/makehaven/) small factories: recipes, production runs, real cost per piece, waste, wholesale
  prices, lots, URA tax stamps register.
- **Farmhaven** (/farmhaven/) farms: herds and animals, health and breeding, milk and eggs, feed and medicine
  formulas, fields and crops, tasks.
- **Count Haven** (/counthaven/) counts livestock with a camera (phone or CCTV) and sends counts to Farmhaven.

## Pictures (every article needs them)

Pictures make people click and keep reading. Every article must have:

1. **A cover picture**: add `image:` and `imageAlt:` to the front matter. **Use a real photo from `blog/images/`**
   (read `blog/images/README.md` for what each photo shows and pick the one that best fits the topic and business type),
   e.g. `image: /blog/images/pharmacy-customer-advice.webp` and `imageAlt: Pharmacist showing a medicine box to a customer`.
   Try not to reuse the cover of the last 3 articles. If no photo fits, use an app screenshot (list below).
2. **One or two screenshots inside the text**, placed right after the paragraph they illustrate, on their own line:
   `![Short description of what the picture shows](/assets/shots/app/marthaven-reports.webp "Caption: one sentence saying what the reader sees and why it matters.")`
   The description in [ ] is required (for blind readers and Google).

Use ONLY these files (all are real screenshots of the apps). The path is
`/assets/shots/app/<app>-<screen>.webp`. **Open the file and look at it before you write the caption**, and describe
only what is really on the screen (screens use example data in Uganda shillings):

- carehaven: expenses, patients, services, team, today
- counthaven: farm, gate, history, photo
- farmhaven: animals, customers, farm, fields, formulas, order, sales, team
- glowhaven: customers, products, reports, sales, sell, stock
- makehaven: order, production, products, reports, sales, sell, team
- marthaven: customers, order, products, reports, sales, sell, stock, team
- partshaven: customers, order, products, reports, sales, sell, stock, team
- pharmhaven: customers, medicines, order, sales, sell, stock, team
- salonhaven: book, customers, products, reports, sales, sell, stock
- stylehaven: customers, products, reports, sales, sell, stock, team
- tillhaven: customers, expenses, kitchen, menu, orders, reports, sell, team

You may also place one photo from `blog/images/` inside the text the same way, if it really helps.
Never download pictures from the internet, never use logos or pictures of other companies, never draw fake screens.

## Writing style

- Plain, warm, practical English. Short sentences and paragraphs. Explain any technical word the first time.
- 900 to 1,600 words. Start with the problem in 2 or 3 sentences, no long introduction.
- Use `##` section headings (they become the table of contents), and `###` if needed. Use lists, numbered steps or a
  small table where they help. Every section must give the reader something they can **do**.
- Local and specific: mention the four countries and local realities (mobile money, power cuts, credit customers)
  where relevant, but don't force it.
- Near the end, one short section on how software helps, mentioning **1 to 3 relevant Haven apps** with links like
  `[Pharmhaven](/pharmhaven/)` and the 21-day free trial. Not salesy; the article must be useful even to someone who
  never buys.
- End with a section `## The short version` of 2 to 4 sentences.
- No emojis, no ALL CAPS, no clickbait, no "In today's fast-paced world".

## File format

Create exactly one file: `blog/posts/YYYY-MM-DD-short-slug.md` (today's date, slug of 3 to 7 lowercase words joined
by hyphens; it becomes the address havennation.app/blog/short-slug/). Content:

```
---
title: The title as it should appear
description: One or two sentences (130 to 160 characters) shown on Google and on the blog list.
date: YYYY-MM-DD
tags: [three, to, five]
apps: [pharmhaven, marthaven]
image: /assets/shots/app/pharmhaven-stock.webp
imageAlt: Pharmhaven expiry and stock screen
---

Article text in Markdown...
```

`apps` must use these keys only: tillhaven, pharmhaven, carehaven, marthaven, stylehaven, glowhaven, salonhaven,
partshaven, makehaven, farmhaven, counthaven. Supported Markdown: `##`/`###` headings, paragraphs, `-` lists,
`1.` lists, `>` quotes, tables, **bold**, *italic*, [links](https://...), pictures as described above. No HTML.

## Check before publishing

1. Run `node _blog/build.cjs` and make sure it ends with "blog: N article(s)" and no error.
2. Check the cover and the 1 or 2 screenshots are there, fit the text, and their captions describe what is really on the screen.
3. Re-read the article once as a strict editor: every fact sourced or general, every Haven feature on the list above,
   no invented numbers or stories, links work, title and description clear.
4. Do not change any other file. Only the one new file in `blog/posts/` is allowed (anything else is rejected).

## Publishing

Commit only the new article and push it to a new branch named `claude/blog-YYYY-MM-DD`:

```
git checkout -b claude/blog-YYYY-MM-DD
git add blog/posts/YYYY-MM-DD-short-slug.md
git commit -m "Blog: <title>"
git push -u origin claude/blog-YYYY-MM-DD
```

A GitHub workflow checks that only a blog article was added, merges it into `main`, and the website (Vercel)
publishes it within a few minutes. Do not open a pull request. Finish by reporting the title, the address
(https://havennation.app/blog/<slug>/) and the sources you used.
