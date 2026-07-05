# Etsy Fee & Profit Calculator — Design Spec

**Date:** 2026-07-04
**Project:** `projects/06-etsy-calculator`
**Scope:** Weekend build. One static page. No backend, no signup, no build step.

## Purpose

Free browser-based Etsy fee calculator targeting the "etsy fee calculator" search cluster. All math client-side — privacy is a stated trust signal. Monetization: contextual affiliate links to Etsy seller tools (EverBee, Alura, eRank, Printify, Sale Samurai — recurring-commission programs), shown only when calculated margin is thin. Display ads deferred until ~10k visits/month, if ever. Own-product upsell (Seller Profit Tracker spreadsheet) is a later phase, out of scope here.

## Architecture

Three files, plain HTML/CSS/vanilla JS, zero dependencies, zero build step:

| File | Responsibility |
|---|---|
| `index.html` | Calculator UI, FAQ section, JSON-LD schema, trust copy, affiliate slot |
| `calc.js` | Pure fee-math functions + reverse calculation + DOM wiring |
| `style.css` | Crafted visual identity (via ui-ux-pro-max + taste-skill at implementation time) |

Analytics: Plausible (or Simple Analytics) script tag — pageviews and referrers only, no cookies. Calculator inputs never leave the browser; the on-page trust claim is scoped to calculator inputs, so analytics does not contradict it.

Deploy: Vercel static hosting. Custom domain selected during implementation (suggest available .com options, e.g. variations on "etsy fee calculator"; ~$10). Vercel subdomain works until domain connects.

## Calculator — Forward Mode

**Inputs:**
- Item price ($)
- Shipping charged to buyer ($)
- Cost of goods (COGS, $) — seller's total cost incl. materials and actual shipping cost
- Offsite ads toggle: off / 12% / 15% (12% = under $10k trailing-12-month sales, 15% = over; simulates "this sale came through an offsite ad")
- Currency conversion toggle: off / 2.5%

**Fee model (US, Etsy Payments):**

Let `R = item price + shipping charged` (revenue).

| Fee | Formula |
|---|---|
| Listing fee | $0.20 flat |
| Transaction fee | 6.5% × R |
| Payment processing | 3% × R + $0.25 |
| Offsite ads (if toggled) | 12% or 15% × R |
| Currency conversion (if toggled) | 2.5% × R |

**Outputs:**
- Itemized fee list (each line above, only applicable ones)
- Total fees
- Net profit = R − COGS − total fees
- Margin % = net profit ÷ R

All currency rounded to cents; margin to one decimal.

## Calculator — Reverse Mode

The differentiator. User fixes: COGS, shipping charged, target margin %, same toggles. Solve for item price.

All percentage fees apply to `R = P + S` (P = item price, S = shipping) plus flat fees `F = 0.20 + 0.25`. Let `k` = sum of active percentage rates (0.065 + 0.03 + offsite + conversion), `m` = target margin.

```
profit = R − COGS − (k·R + F) = m·R
R(1 − k − m) = COGS + F
R = (COGS + F) / (1 − k − m)
P = R − S
```

Closed form, no iteration. Guard rails: if `1 − k − m ≤ 0` (target margin impossible given fees), show explanatory message instead of a number. If solved P ≤ 0, likewise explain.

## UI Behavior

- Live recalculation on input (no submit button)
- Mode switch: tabs or segmented control — "What will I earn?" / "What should I charge?"
- Mobile-first responsive; inputs use `inputmode="decimal"`
- Sensible defaults prefilled (e.g. $25 item, $5 shipping, $8 COGS) so the page shows a worked example immediately — also serves the "$25 sale" FAQ query

## Affiliate Slot

- Shown only when computed margin % < threshold constant (`MARGIN_THRESHOLD = 20`)
- Copy pattern: "Margins thin? Here's how to find higher-margin keywords →"
- Link href is a named constant (`AFFILIATE_URL` placeholder) — swapped in after program approval, no structural change needed
- One link, under results, contextual. No banners, no popups.

## SEO / Content

- `<title>` + meta description targeting "etsy fee calculator" and close variants
- FAQ section answering real queries, each Q&A in `FAQPage` JSON-LD:
  - Does Etsy take a cut of shipping? (yes — transaction + processing fees apply to shipping)
  - How much does Etsy take from a $25 sale? (worked example matching default inputs)
  - What is Etsy's transaction fee?
  - How much are Etsy offsite ads fees, and can I opt out?
  - Does Etsy charge for listing renewals?
- `WebApplication` JSON-LD for the calculator itself
- Trust copy near calculator: "Your numbers are calculated entirely in your browser — nothing you type is ever sent anywhere."
- Performance target: Lighthouse ≥ 95 all categories (trivial at this size — no images above the fold, system or single self-hosted font, inline critical CSS if needed)
- Fee rates cited with "rates current as of [month year]" note + link to Etsy's official fee page

## Error Handling

- Non-numeric / negative inputs: clamp to 0, no error modals
- Reverse mode impossible-margin case: inline explanatory message (see above)
- No network calls except analytics — nothing to fail

## Testing

- `calc.js` fee functions are pure — unit-testable with vitest (repo already uses vitest in project 01; mirror that harness)
- Test cases: known worked examples (e.g. $25 + $5 shipping US sale), offsite ads on/off, currency conversion, reverse-calc round-trip (forward(reverse(m)) returns m), impossible-margin guard, zero/edge inputs
- Manual: Lighthouse run + rich-results test for FAQ schema before launch

## Out of Scope (v1)

- Non-US payment processing regions
- Shareable/downloadable result graphic (screenshot manually for first Pinterest pins)
- Multi-page blog content
- Display ads
- Seller Profit Tracker upsell product

## Follow-on (post-build, separate efforts)

- Extract `micro-tool.md` skill file: fee/profit calculator as repeatable pattern (Gumroad, Depop, Poshmark, Amazon Handmade variants — each a near-zero-cost Haiku execution targeting its own keyword)
- Week-one distribution: answer fee questions in r/EtsySellers and r/Etsy with real answers + link, Pinterest fee-breakdown graphics, free-tool directory submissions
- Apply to 2–3 affiliate programs once page is live; swap placeholder URL
