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

function isValidNumericInput(value) {
  return !isNaN(parseFloat(value));
}

function renderForward() {
  // Guard against empty/NaN inputs; skip render if any required field is invalid
  if (!isValidNumericInput(els.itemPrice.value) ||
      !isValidNumericInput(els.shipping.value) ||
      !isValidNumericInput(els.cogs.value) ||
      !isValidNumericInput(els.offsiteAds.value)) {
    return;
  }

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
  // Guard against empty/NaN inputs; skip render if any required field is invalid
  if (!isValidNumericInput(els.revShipping.value) ||
      !isValidNumericInput(els.revCogs.value) ||
      !isValidNumericInput(els.revTargetMargin.value) ||
      !isValidNumericInput(els.revOffsiteAds.value)) {
    return;
  }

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
