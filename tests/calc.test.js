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

  it("rejects non-numeric target margin (undefined)", () => {
    const r = solveItemPrice({
      shipping: 5,
      cogs: 8,
      targetMarginPercent: undefined,
      offsiteAdsRate: 0,
      currencyConversion: false,
    });
    expect(r.possible).toBe(false);
    expect(typeof r.reason).toBe("string");
  });

  it("rejects non-numeric target margin (NaN)", () => {
    const r = solveItemPrice({
      shipping: 5,
      cogs: 8,
      targetMarginPercent: NaN,
      offsiteAdsRate: 0,
      currencyConversion: false,
    });
    expect(r.possible).toBe(false);
    expect(typeof r.reason).toBe("string");
  });

  it("rejects non-numeric target margin (string)", () => {
    const r = solveItemPrice({
      shipping: 5,
      cogs: 8,
      targetMarginPercent: "abc",
      offsiteAdsRate: 0,
      currencyConversion: false,
    });
    expect(r.possible).toBe(false);
    expect(typeof r.reason).toBe("string");
  });
});
