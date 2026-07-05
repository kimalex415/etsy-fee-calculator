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
  const paymentProcessingFee = revenue > 0 ? round2(PAYMENT_PCT * revenue + PAYMENT_FLAT) : 0;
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

  if (!Number.isFinite(m)) {
    return {
      possible: false,
      reason: "Target margin must be a finite number.",
    };
  }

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
