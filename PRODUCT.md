# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
One person, the owner (Lior), tracking his own weight, food and steps toward a goal weight of 84 kg. He opens it mostly on his phone, several times a day: to see what is left to eat today, after a meal is logged, and in the morning after weighing. Nobody else uses it.

## Product Purpose
A personal dashboard ("מדדים") that turns daily logs (morning weight, meals with calories and protein, steps) into answers: how much is left to eat today, whether the deficit is on plan, what the weight trend says, and how far each number can be trusted. Success: he knows in a few seconds where he stands today and whether the trend is real.

## Positioning
Built around his own data and his own rules: burn = 2,150 + steps × 0.045, the day turns at 4 AM, estimates are marked exact/partial/estimate with a range, and the trend is read through smoothing instead of single weigh-ins. It says how sure each number is.

## Operating Context
- Meals are logged by Claude in chat into `v2/data/coach.json` (repo liornim/Weight_App), from photos and his reports; the site reads that file. Steps also come live from a Cloudflare Worker (hc-steps).
- Used alongside a Home-screen widget and Samsung Health on an Android phone.
- Trips get their own tab (e.g. Lisbon 30.12–6.1) with a daily budget and a banked bonus.
- Static site on GitHub Pages: `/v2/` is the dashboard; `/` is the older detailed view sharing the same engine (`js/lib`, `js/core`).

## Capabilities and Constraints
- Hebrew, right-to-left throughout; numbers in Latin digits.
- Static HTML, CSS and vanilla JavaScript; no build step beyond `node v2/stamp.js`, which stamps the version into asset URLs.
- Every site change bumps the visible version (`BUILD`/`VERSION` in `v2/js/app.js`).
- Content, links and functions stay as they are in this redesign; only the look changes.
- Tabs include home, trip, budget, entry, weight, goals, data and more; the home tab opens first.

## Evidence on Hand
Real data in `v2/data/coach.json` (daily entries since autumn 2026). No testimonials or outside users; none to invent.

## Product Principles
- Answer today first: what is left, what is missing (protein), what is on plan.
- Keep fact, estimate and guess visibly separate.
- Honest over encouraging: show an overrun plainly.
- Fast on a phone, one hand, in a few seconds.

## Accessibility & Inclusion
Phone screens, RTL Hebrew; readable contrast in light and dark. No other stated needs.
