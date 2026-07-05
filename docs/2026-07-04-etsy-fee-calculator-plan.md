# Etsy Fee & Profit Calculator Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a single static page (`projects/06-etsy-calculator/`) that calculates Etsy seller fees/profit/margin and reverse-solves target price for a target margin, with FAQ SEO content and a margin-conditional affiliate slot.

**Architecture:** Plain HTML/CSS/vanilla JS ESM, zero build step. `calc.js` holds pure fee-math functions (unit tested with vitest, mirroring project 01's harness pattern). `index.html` wires the DOM. `style.css` is a separate crafted stylesheet. No backend, no framework, no bundler.

**Tech Stack:** HTML5, vanilla JS (ES modules), CSS3, vitest (dev-only, for `calc.js` unit tests), Plausible analytics `<script>` tag, Vercel static hosting.

## Global Constraints

- Zero backend, zero signup, zero data leaves the browser (calculator inputs never transmitted) — spec section "Purpose"
- US-only payment processing rates for v1 — spec section "Calculator — Forward Mode"
- Rates: listing $0.20 flat, transaction 6.5% × R, payment processing 3% × R + $0.25, offsite ads 12%/15% × R (toggle), currency conversion 2.5% × R (toggle), where R = item price + shipping charged — spec section "Fee model"
- Reverse mode uses closed-form algebra, no iteration: `R = (COGS + F) / (1 − k − m)`, `P = R − S` — spec section "Calculator — Reverse Mode"
- `MARGIN_THRESHOLD = 20` (percent) gates the affiliate slot; affiliate URL is a named placeholder constant, not a live link — spec section "Affiliate Slot"
- No shareable graphic export, no multi-page content, no display ads in v1 — spec section "Out of Scope (v1)"
- All currency rounds to cents; margin rounds to one decimal — spec section "Fee model"

---

## File Structure

- Create: `projects/06-etsy-calculator/calc.js` — pure fee-math + reverse-calc functions, ES module exports, no DOM code
- Create: `projects/06-etsy-calculator/app.js` — DOM wiring: reads inputs, calls `calc.js`, renders output, affiliate slot toggle
- Create: `projects/06-etsy-calculator/index.html` — markup, FAQ content, JSON-LD schema, analytics script tag, links `style.css` and `app.js`
- Create: `projects/06-etsy-calculator/style.css` — crafted visual identity
- Create: `projects/06-etsy-calculator/tests/calc.test.js` — vitest unit tests for `calc.js`
- Create: `projects/06-etsy-calculator/package.json` — minimal, vitest devDependency + `test` script
- Create: `projects/06-etsy-calculator/vitest.config.js` — plain JS project config (no TS)
- Create: `projects/06-etsy-calculator/vercel.json` — static output config
- Create: `projects/06-etsy-calculator/README.md` — how to run/test/deploy

---

## Task 1: Fee-math core (`calc.js`) with failing tests first

**Files:**
- Create: `projects/06-etsy-calculator/package.json`
- Create: `projects/06-etsy-calculator/vitest.config.js`
- Create: `projects/06-etsy-calculator/calc.js`
- Test: `projects/06-etsy-calculator/tests/calc.test.js`

**Interfaces:**
- Produces:
  - `computeFees({ itemPrice, shipping, cogs, offsiteAdsRate, currencyConversion }) -> { listingFee, transactionFee, paymentProcessingFee, offsiteAdsFee, currencyConversionFee, totalFees, netProfit, marginPercent }`
    - `offsiteAdsRate`: `0 | 0.12 | 0.15`
    - `currencyConversion`: `boolean`
    - All money fields rounded to 2 decimals; `marginPercent` rounded to 1 decimal
  - `solveItemPrice({ shipping, cogs, targetMarginPercent, offsiteAdsRate, currencyConversion }) -> { itemPrice: number, possible: true } | { possible: false, reason: string }`
    - `itemPrice` rounded to 2 decimals

- [ ] **Step 1: Create package.json**

```json
{
  "name": "etsy-fee-calculator",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "vitest run"
  },
  "devDependencies": {
    "vitest": "^4.1.9"
  }
}
```

- [ ] **Step 2: Create vitest.config.js**

```js
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
  },
});
```

- [ ] **Step 3: Install dependencies**

Run: `cd projects/06-etsy-calculator && npm install`
Expected: `node_modules` created, no errors.

- [ ] **Step 4: Write failing tests for computeFees**

```js
// tests/calc.test.js
import { describe, expect, it } from "vitest";
import { computeFees, solveItemPrice } from "../calc.js";

describe("computeFees", () => {
  it("computes fees for a $25 item + $5 shipping, no toggles", () => {
    const r = computeFees({
      itemPrice: 25,
      shipping: 5,
      cogs: 8,
      offsiteAdsRate: 0,
      currencyConversion: false,
    });
    // R = 30
    expect(r.listingFee).toBe(0.2);
    expect(r.transactionFee).toBe(1.95); // 6.5% * 30
    expect(r.paymentProcessingFee).toBe(1.15); // 3% * 30 + 0.25
    expect(r.offsiteAdsFee).toBe(0);
    expect(r.currencyConversionFee).toBe(0);
    expect(r.totalFees).toBe(3.3); // 0.20 + 1.95 + 1.15
    expect(r.netProfit).toBe(18.7); // 30 - 8 - 3.30
    expect(r.marginPercent).toBe(62.3); // 18.70 / 30 = 62.333...
  });

  it("applies offsite ads fee when toggled on at 12%", () => {
    const r = computeFees({
      itemPrice: 25,
      shipping: 5,
      cogs: 8,
      offsiteAdsRate: 0.12,
      currencyConversion: false,
    });
    expect(r.offsiteAdsFee).toBe(3.6); // 12% * 30
    expect(r.totalFees).toBe(6.9); // 3.30 + 3.60
    expect(r.netProfit).toBe(15.1); // 30 - 8 - 6.90
  });

  it("applies offsite ads fee at 15%", () => {
    const r = computeFees({
      itemPrice: 25,
      shipping: 5,
      cogs: 8,
      offsiteAdsRate: 0.15,
      currencyConversion: false,
    });
    expect(r.offsiteAdsFee).toBe(4.5); // 15% * 30
  });

  it("applies currency conversion fee when toggled on", () => {
    const r = computeFees({
      itemPrice: 25,
      shipping: 5,
      cogs: 8,
      offsiteAdsRate: 0,
      currencyConversion: true,
    });
    expect(r.currencyConversionFee).toBe(0.75); // 2.5% * 30
    expect(r.totalFees).toBe(4.05); // 3.30 + 0.75
  });

  it("clamps negative inputs to zero", () => {
    const r = computeFees({
      itemPrice: -10,
      shipping: -5,
      cogs: -8,
      offsiteAdsRate: 0,
      currencyConversion: false,
    });
    expect(r.listingFee).toBe(0.2);
    expect(r.transactionFee).toBe(0);
    expect(r.netProfit).toBe(-0.2); // 0 - 0 - 0.20
  });
});

describe("solveItemPrice", () => {
  it("solves item price for a target margin with no toggles", () => {
    const r = solveItemPrice({
      shipping: 5,
      cogs: 8,
      targetMarginPercent: 62.3,
      offsiteAdsRate: 0,
      currencyConversion: false,
    });
    expect(r.possible).toBe(true);
    expect(Math.abs(r.itemPrice - 25)).toBeLessThan(0.05);
  });

  it("round-trips with computeFees within rounding tolerance", () => {
    const solved = solveItemPrice({
      shipping: 5,
      cogs: 8,
      targetMarginPercent: 40,
      offsiteAdsRate: 0.12,
      currencyConversion: false,
    });
    expect(solved.possible).toBe(true);
    const check = computeFees({
      itemPrice: solved.itemPrice,
      shipping: 5,
      cogs: 8,
      offsiteAdsRate: 0.12,
      currencyConversion: false,
    });
    expect(Math.abs(check.marginPercent - 40)).toBeLessThan(0.5);
  });

  it("reports impossible when target margin plus fee rate meets or exceeds 100%", () => {
    const r = solveItemPrice({
      shipping: 5,
      cogs: 8,
      targetMarginPercent: 95,
      offsiteAdsRate: 0.15,
      currencyConversion: true,
      });
    expect(r.possible).toBe(false);
    expect(typeof r.reason).toBe("string");
  });
});
```

- [ ] **Step 5: Run tests to verify they fail**

Run: `cd projects/06-etsy-calculator && npm test`
Expected: FAIL — `calc.js` does not exist / exports not found.

- [ ] **Step 6: Implement calc.js**

```js
// calc.js
const LISTING_FEE = 0.2;
const TRANSACTION_RATE = 0.065;
const PAYMENT_PCT = 0.03;
const PAYMENT_FLAT = 0.25;

function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function round1(n) {
  return Math.round((n + Number.EPSILON) * 10) / 10;
}

function clampNonNegative(n) {
  const num = Number(n);
  if (!Number.isFinite(num) || num < 0) return 0;
  return num;
}

export function computeFees({
  itemPrice,
  shipping,
  cogs,
  offsiteAdsRate = 0,
  currencyConversion = false,
}) {
  const price = clampNonNegative(itemPrice);
  const ship = clampNonNegative(shipping);
  const cost = clampNonNegative(cogs);
  const revenue = price + ship;

  const listingFee = LISTING_FEE;
  const transactionFee = round2(TRANSACTION_RATE * revenue);
  const paymentProcessingFee = round2(PAYMENT_PCT * revenue + PAYMENT_FLAT);
  const offsiteAdsFee = offsiteAdsRate > 0 ? round2(offsiteAdsRate * revenue) : 0;
  const currencyConversionFee = currencyConversion ? round2(0.025 * revenue) : 0;

  const totalFees = round2(
    listingFee + transactionFee + paymentProcessingFee + offsiteAdsFee + currencyConversionFee
  );
  const netProfit = round2(revenue - cost - totalFees);
  const marginPercent = revenue > 0 ? round1((netProfit / revenue) * 100) : 0;

  return {
    listingFee,
    transactionFee,
    paymentProcessingFee,
    offsiteAdsFee,
    currencyConversionFee,
    totalFees,
    netProfit,
    marginPercent,
  };
}

export function solveItemPrice({
  shipping,
  cogs,
  targetMarginPercent,
  offsiteAdsRate = 0,
  currencyConversion = false,
}) {
  const ship = clampNonNegative(shipping);
  const cost = clampNonNegative(cogs);
  const m = Number(targetMarginPercent) / 100;

  const k = TRANSACTION_RATE + PAYMENT_PCT + offsiteAdsRate + (currencyConversion ? 0.025 : 0);
  const flat = LISTING_FEE + PAYMENT_FLAT;
  const denominator = 1 - k - m;

  if (denominator <= 0) {
    return {
      possible: false,
      reason:
        "That margin isn't reachable with these fees — the combined fee rate and target margin exceed 100% of revenue.",
    };
  }

  const revenue = (cost + flat) / denominator;
  const itemPrice = revenue - ship;

  if (itemPrice <= 0) {
    return {
      possible: false,
      reason:
        "Shipping charged already covers more than the target allows — lower the target margin or shipping charge.",
    };
  }

  return { possible: true, itemPrice: round2(itemPrice) };
}
```

- [ ] **Step 7: Run tests to verify they pass**

Run: `cd projects/06-etsy-calculator && npm test`
Expected: PASS — all tests in `tests/calc.test.js` green.

- [ ] **Step 8: Commit**

```bash
git add projects/06-etsy-calculator/package.json projects/06-etsy-calculator/vitest.config.js projects/06-etsy-calculator/calc.js projects/06-etsy-calculator/tests/calc.test.js
git commit -m "feat(06): add pure fee-math and reverse-solve calc core with tests"
```

---

## Task 2: HTML markup + DOM wiring (`index.html`, `app.js`)

**Files:**
- Create: `projects/06-etsy-calculator/index.html`
- Create: `projects/06-etsy-calculator/app.js`

**Interfaces:**
- Consumes: `computeFees(...)`, `solveItemPrice(...)` from `calc.js` (Task 1)
- Produces: DOM elements with fixed `id`s that Task 3 (CSS) and Task 4 (FAQ/schema, same file) style/extend:
  - `#mode-forward`, `#mode-reverse` (tab buttons)
  - `#forward-panel`, `#reverse-panel` (mode panels)
  - Forward inputs: `#item-price`, `#shipping`, `#cogs`, `#offsite-ads`, `#currency-conversion`
  - Reverse inputs: `#rev-shipping`, `#rev-cogs`, `#rev-target-margin`, `#rev-offsite-ads`, `#rev-currency-conversion`
  - Output: `#fee-breakdown` (list), `#net-profit`, `#margin-percent`, `#reverse-result`, `#reverse-error`
  - Affiliate slot: `#affiliate-slot` (hidden by default via `hidden` attribute)

- [ ] **Step 1: Create index.html skeleton with forward/reverse panels**

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Etsy Fee Calculator — See Your Real Profit Before You List</title>
  <meta name="description" content="Free Etsy fee calculator. See listing, transaction, payment processing, and offsite ads fees itemized, plus your real net profit and margin. All math runs in your browser." />
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <main class="page">
    <header class="page-header">
      <h1>Etsy Fee Calculator</h1>
      <p class="tagline">See exactly what Etsy takes — and what you actually keep.</p>
    </header>

    <section class="calculator" aria-label="Fee calculator">
      <div class="tabs" role="tablist">
        <button id="mode-forward" role="tab" aria-selected="true" aria-controls="forward-panel" class="tab active">What will I earn?</button>
        <button id="mode-reverse" role="tab" aria-selected="false" aria-controls="reverse-panel" class="tab">What should I charge?</button>
      </div>

      <div id="forward-panel" role="tabpanel" class="panel">
        <div class="field-group">
          <label for="item-price">Item price ($)</label>
          <input id="item-price" type="number" inputmode="decimal" min="0" step="0.01" value="25" />
        </div>
        <div class="field-group">
          <label for="shipping">Shipping charged to buyer ($)</label>
          <input id="shipping" type="number" inputmode="decimal" min="0" step="0.01" value="5" />
        </div>
        <div class="field-group">
          <label for="cogs">Cost of goods ($)</label>
          <input id="cogs" type="number" inputmode="decimal" min="0" step="0.01" value="8" />
        </div>
        <div class="field-group toggle-group">
          <label for="offsite-ads">Offsite ads</label>
          <select id="offsite-ads">
            <option value="0">Off</option>
            <option value="0.12">On — 12% (under $10k/yr sales)</option>
            <option value="0.15">On — 15% (over $10k/yr sales)</option>
          </select>
        </div>
        <div class="field-group toggle-group">
          <label for="currency-conversion">
            <input id="currency-conversion" type="checkbox" />
            Currency conversion fee (2.5%)
          </label>
        </div>

        <div class="results" aria-live="polite">
          <ul id="fee-breakdown" class="fee-breakdown"></ul>
          <p class="result-line">Net profit: <strong id="net-profit"></strong></p>
          <p class="result-line">Margin: <strong id="margin-percent"></strong></p>
        </div>

        <p id="affiliate-slot" class="affiliate-slot" hidden>
          Margins thin? <a id="affiliate-link" href="#" rel="sponsored noopener" target="_blank">Here's how to find higher-margin keywords →</a>
        </p>
      </div>

      <div id="reverse-panel" role="tabpanel" class="panel" hidden>
        <div class="field-group">
          <label for="rev-shipping">Shipping charged to buyer ($)</label>
          <input id="rev-shipping" type="number" inputmode="decimal" min="0" step="0.01" value="5" />
        </div>
        <div class="field-group">
          <label for="rev-cogs">Cost of goods ($)</label>
          <input id="rev-cogs" type="number" inputmode="decimal" min="0" step="0.01" value="8" />
        </div>
        <div class="field-group">
          <label for="rev-target-margin">Target margin (%)</label>
          <input id="rev-target-margin" type="number" inputmode="decimal" min="0" max="99" step="0.1" value="50" />
        </div>
        <div class="field-group toggle-group">
          <label for="rev-offsite-ads">Offsite ads</label>
          <select id="rev-offsite-ads">
            <option value="0">Off</option>
            <option value="0.12">On — 12%</option>
            <option value="0.15">On — 15%</option>
          </select>
        </div>
        <div class="field-group toggle-group">
          <label for="rev-currency-conversion">
            <input id="rev-currency-conversion" type="checkbox" />
            Currency conversion fee (2.5%)
          </label>
        </div>

        <div class="results" aria-live="polite">
          <p id="reverse-result" class="result-line"></p>
          <p id="reverse-error" class="error-line" hidden></p>
        </div>
      </div>
    </section>

    <p class="trust-copy">Your numbers are calculated entirely in your browser — nothing you type is ever sent anywhere.</p>

  </main>
  <script type="module" src="app.js"></script>
</body>
</html>
```

- [ ] **Step 2: Create app.js wiring inputs to calc.js**

```js
// app.js
import { computeFees, solveItemPrice } from "./calc.js";

const MARGIN_THRESHOLD = 20;
const AFFILIATE_URL = "#AFFILIATE_URL_PLACEHOLDER";

const els = {
  modeForward: document.getElementById("mode-forward"),
  modeReverse: document.getElementById("mode-reverse"),
  forwardPanel: document.getElementById("forward-panel"),
  reversePanel: document.getElementById("reverse-panel"),
  itemPrice: document.getElementById("item-price"),
  shipping: document.getElementById("shipping"),
  cogs: document.getElementById("cogs"),
  offsiteAds: document.getElementById("offsite-ads"),
  currencyConversion: document.getElementById("currency-conversion"),
  feeBreakdown: document.getElementById("fee-breakdown"),
  netProfit: document.getElementById("net-profit"),
  marginPercent: document.getElementById("margin-percent"),
  affiliateSlot: document.getElementById("affiliate-slot"),
  affiliateLink: document.getElementById("affiliate-link"),
  revShipping: document.getElementById("rev-shipping"),
  revCogs: document.getElementById("rev-cogs"),
  revTargetMargin: document.getElementById("rev-target-margin"),
  revOffsiteAds: document.getElementById("rev-offsite-ads"),
  revCurrencyConversion: document.getElementById("rev-currency-conversion"),
  reverseResult: document.getElementById("reverse-result"),
  reverseError: document.getElementById("reverse-error"),
};

els.affiliateLink.href = AFFILIATE_URL;

function fmtMoney(n) {
  return `$${n.toFixed(2)}`;
}

function renderForward() {
  const result = computeFees({
    itemPrice: parseFloat(els.itemPrice.value),
    shipping: parseFloat(els.shipping.value),
    cogs: parseFloat(els.cogs.value),
    offsiteAdsRate: parseFloat(els.offsiteAds.value),
    currencyConversion: els.currencyConversion.checked,
  });

  const lines = [
    ["Listing fee", result.listingFee],
    ["Transaction fee (6.5%)", result.transactionFee],
    ["Payment processing (3% + $0.25)", result.paymentProcessingFee],
  ];
  if (result.offsiteAdsFee > 0) lines.push(["Offsite ads fee", result.offsiteAdsFee]);
  if (result.currencyConversionFee > 0) lines.push(["Currency conversion fee", result.currencyConversionFee]);

  els.feeBreakdown.innerHTML = lines
    .map(([label, amt]) => `<li><span>${label}</span><span>${fmtMoney(amt)}</span></li>`)
    .join("");
  els.feeBreakdown.innerHTML += `<li class="total"><span>Total fees</span><span>${fmtMoney(result.totalFees)}</span></li>`;

  els.netProfit.textContent = fmtMoney(result.netProfit);
  els.marginPercent.textContent = `${result.marginPercent}%`;

  if (result.marginPercent < MARGIN_THRESHOLD) {
    els.affiliateSlot.hidden = false;
  } else {
    els.affiliateSlot.hidden = true;
  }
}

function renderReverse() {
  const result = solveItemPrice({
    shipping: parseFloat(els.revShipping.value),
    cogs: parseFloat(els.revCogs.value),
    targetMarginPercent: parseFloat(els.revTargetMargin.value),
    offsiteAdsRate: parseFloat(els.revOffsiteAds.value),
    currencyConversion: els.revCurrencyConversion.checked,
  });

  if (result.possible) {
    els.reverseResult.textContent = `Charge ${fmtMoney(result.itemPrice)} for the item.`;
    els.reverseResult.hidden = false;
    els.reverseError.hidden = true;
  } else {
    els.reverseResult.hidden = true;
    els.reverseError.textContent = result.reason;
    els.reverseError.hidden = false;
  }
}

function switchMode(mode) {
  const forward = mode === "forward";
  els.modeForward.classList.toggle("active", forward);
  els.modeReverse.classList.toggle("active", !forward);
  els.modeForward.setAttribute("aria-selected", String(forward));
  els.modeReverse.setAttribute("aria-selected", String(!forward));
  els.forwardPanel.hidden = !forward;
  els.reversePanel.hidden = forward;
}

els.modeForward.addEventListener("click", () => switchMode("forward"));
els.modeReverse.addEventListener("click", () => switchMode("reverse"));

[els.itemPrice, els.shipping, els.cogs, els.offsiteAds, els.currencyConversion].forEach((el) =>
  el.addEventListener("input", renderForward)
);
[els.revShipping, els.revCogs, els.revTargetMargin, els.revOffsiteAds, els.revCurrencyConversion].forEach((el) =>
  el.addEventListener("input", renderReverse)
);

renderForward();
renderReverse();
```

- [ ] **Step 3: Manual verification**

Run: `cd projects/06-etsy-calculator && npx serve .` (or any static file server)
Open in browser, confirm: default $25/$5/$8 shows fee breakdown, net profit, margin; toggling offsite ads/currency conversion updates numbers live; switching to reverse tab and entering target margin shows a computed price; margin below 20% shows the affiliate line, above 20% hides it.

- [ ] **Step 4: Commit**

```bash
git add projects/06-etsy-calculator/index.html projects/06-etsy-calculator/app.js
git commit -m "feat(06): wire calculator UI to fee-math core with mode switching"
```

---

## Task 3: Crafted visual identity (`style.css`)

**Files:**
- Create: `projects/06-etsy-calculator/style.css`

**Interfaces:**
- Consumes: element IDs/classes from Task 2's `index.html` (`.page`, `.tabs`, `.tab`, `.panel`, `.field-group`, `.results`, `.fee-breakdown`, `.affiliate-slot`, `.trust-copy`, `.error-line`)

- [ ] **Step 1: Invoke design skills for direction**

Before writing CSS, invoke `ui-ux-pro-max` and one applicable `taste-skill` (e.g. `taste-skill:minimalist-skill`) to pick a concrete palette, font pairing, and spacing scale for a seller-facing utility tool — trustworthy, fast-reading, not generic AI-tool look. Record the chosen palette/fonts as a comment at the top of `style.css`.

- [ ] **Step 2: Write style.css**

Implement responsive, mobile-first styles for all classes/IDs referenced in `index.html`: page layout with centered max-width container, tab styling with active state, form field spacing and input styling, fee-breakdown list with aligned label/amount columns and a visually distinct total row, results area emphasis on net profit/margin, affiliate-slot as a subtle inline callout (not banner-styled), error-line in a warning color, trust-copy as small muted footer text. Use system font stack or one self-hosted font (no external font CDN, to keep Lighthouse/perf and CSP-friendliness). No CSS framework dependency.

- [ ] **Step 3: Manual verification**

Open `index.html` in a browser at mobile width (375px) and desktop width (1280px). Confirm no horizontal scroll, inputs are comfortably tappable, fee-breakdown list is legible, tab switching visually clear.

- [ ] **Step 4: Commit**

```bash
git add projects/06-etsy-calculator/style.css
git commit -m "feat(06): add crafted visual identity stylesheet"
```

---

## Task 4: FAQ content + schema.org markup + analytics

**Files:**
- Modify: `projects/06-etsy-calculator/index.html`

**Interfaces:**
- Consumes: none (pure content addition to existing file from Task 2)
- Produces: `<section class="faq">` block, two `<script type="application/ld+json">` blocks, one analytics `<script>` tag — all appended before `</main>` / in `<head>` as noted below

- [ ] **Step 1: Add FAQPage JSON-LD and WebApplication JSON-LD to `<head>`**

Insert before `</head>`:

```html
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    "name": "Etsy Fee Calculator",
    "applicationCategory": "BusinessApplication",
    "operatingSystem": "Any",
    "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
    "description": "Free calculator for Etsy seller fees, net profit, margin, and reverse price-to-margin solving."
  }
  </script>
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [
      {
        "@type": "Question",
        "name": "Does Etsy take a cut of shipping?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Yes. Etsy's 6.5% transaction fee and the payment processing fee both apply to the shipping amount you charge the buyer, not just the item price."
        }
      },
      {
        "@type": "Question",
        "name": "How much does Etsy take from a $25 sale?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "On a $25 item with $5 shipping (no offsite ads), Etsy takes about $3.30 in fees: $0.20 listing fee, $1.95 transaction fee (6.5%), and $1.15 payment processing (3% + $0.25)."
        }
      },
      {
        "@type": "Question",
        "name": "What is Etsy's transaction fee?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Etsy charges a 6.5% transaction fee on the total sale price, including shipping and gift wrapping, for every completed order."
        }
      },
      {
        "@type": "Question",
        "name": "How much are Etsy offsite ads fees, and can I opt out?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Offsite ads fees are 15% of the order total, or 12% for sellers with under $10,000 in trailing 12-month sales. Shops under $10,000/year in sales can opt out; above that threshold, participation is mandatory once you've made a sale from an offsite ad."
        }
      },
      {
        "@type": "Question",
        "name": "Does Etsy charge for listing renewals?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Yes. Each listing costs $0.20 and automatically renews every 4 months (or when it sells/expires), charging another $0.20 each time."
        }
      }
    ]
  }
  </script>
```

- [ ] **Step 2: Add analytics script tag to `<head>`**

Insert (placeholder site ID to be swapped at deploy time):

```html
  <script defer data-domain="REPLACE_WITH_DOMAIN" src="https://plausible.io/js/script.js"></script>
```

- [ ] **Step 3: Add visible FAQ section before `</main>`**

```html
    <section class="faq" aria-label="Frequently asked questions">
      <h2>Etsy Fee FAQ</h2>
      <details>
        <summary>Does Etsy take a cut of shipping?</summary>
        <p>Yes. The 6.5% transaction fee and the payment processing fee both apply to the shipping amount you charge the buyer, not just the item price.</p>
      </details>
      <details>
        <summary>How much does Etsy take from a $25 sale?</summary>
        <p>On a $25 item with $5 shipping (no offsite ads), Etsy takes about $3.30 in fees: $0.20 listing fee, $1.95 transaction fee (6.5%), and $1.15 payment processing (3% + $0.25).</p>
      </details>
      <details>
        <summary>What is Etsy's transaction fee?</summary>
        <p>Etsy charges a 6.5% transaction fee on the total sale price, including shipping and gift wrapping, for every completed order.</p>
      </details>
      <details>
        <summary>How much are Etsy offsite ads fees, and can I opt out?</summary>
        <p>Offsite ads fees are 15% of the order total, or 12% for sellers with under $10,000 in trailing 12-month sales. Shops under that threshold can opt out; above it, participation is mandatory once you've made a sale from an offsite ad.</p>
      </details>
      <details>
        <summary>Does Etsy charge for listing renewals?</summary>
        <p>Yes. Each listing costs $0.20 and automatically renews every 4 months (or when it sells/expires), charging another $0.20 each time.</p>
      </details>
      <p class="rates-note">Rates current as of July 2026. See <a href="https://www.etsy.com/legal/fees/" rel="noopener" target="_blank">Etsy's official fee page</a> for the latest terms.</p>
    </section>
```

- [ ] **Step 4: Manual verification**

Run Google's Rich Results Test (or schema.org validator) against the page source for both JSON-LD blocks — confirm no errors. Confirm FAQ `<details>` sections expand/collapse and match the JSON-LD content verbatim.

- [ ] **Step 5: Commit**

```bash
git add projects/06-etsy-calculator/index.html
git commit -m "feat(06): add FAQ content, JSON-LD schema, and analytics tag"
```

---

## Task 5: Deploy config + README

**Files:**
- Create: `projects/06-etsy-calculator/vercel.json`
- Create: `projects/06-etsy-calculator/README.md`

**Interfaces:**
- Consumes: none

- [ ] **Step 1: Create vercel.json**

```json
{
  "cleanUrls": true,
  "trailingSlash": false
}
```

- [ ] **Step 2: Create README.md**

```markdown
# Etsy Fee Calculator

Static, client-side Etsy seller fee/profit/margin calculator with a reverse price-solver mode.

## Run locally

npx serve .

## Test

npm install
npm test

## Deploy

vercel --prod

Set `data-domain` in `index.html`'s analytics script tag to the production domain before deploying, and swap `AFFILIATE_URL` in `app.js` once an affiliate program is approved.
```

- [ ] **Step 3: Suggest custom domain options**

Before or alongside the Vercel deploy, propose 3-5 available `.com` domain candidates (e.g. variations on "etsy fee calculator") for the user to purchase and connect in the Vercel dashboard. This is a suggestion step, not an automated purchase — domain registration requires the user's own account/payment.

- [ ] **Step 4: Deploy to Vercel and verify**

Run: `cd projects/06-etsy-calculator && vercel --prod`
Expected: deployment succeeds, URL returned; open it and confirm the calculator loads and functions match local testing from Task 2/3/4.

- [ ] **Step 5: Commit**

```bash
git add projects/06-etsy-calculator/vercel.json projects/06-etsy-calculator/README.md
git commit -m "chore(06): add deploy config and README"
```

---

## Task 6: Full test suite + Lighthouse pass

**Files:**
- Modify: `projects/06-etsy-calculator/tests/calc.test.js` (only if gaps found)

**Interfaces:**
- Consumes: all prior tasks' deliverables

- [ ] **Step 1: Run full test suite**

Run: `cd projects/06-etsy-calculator && npm test`
Expected: all tests pass, 0 failures.

- [ ] **Step 2: Run Lighthouse against the deployed URL**

Run: Chrome DevTools Lighthouse (or `npx lighthouse <deployed-url> --view`)
Expected: Performance, Accessibility, Best Practices, SEO all ≥ 95. If any category is below 95, note the specific failing audit and fix it (e.g. missing meta viewport, color contrast, missing alt text) before proceeding.

- [ ] **Step 3: Final commit if fixes were needed**

```bash
git add -A
git commit -m "fix(06): address Lighthouse audit findings"
```

(Skip this commit if Step 2 required no changes.)
