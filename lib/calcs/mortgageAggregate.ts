// lib/calcs/mortgageAggregate.ts
// אגרגציה של כמה מסלולים למשכנתה אחת (MVP, אינדיקטיבי)

import type { MortgageDraft, MortgagePartDraft } from "@/lib/storage";
import { calcMonthlyPaymentAnnuity } from "./annuity";

export type PartAggregate = {
  partId: string;
  label: string;
  balance: number;
  ratePercent: number;
  yearsRemaining: number;
  rateType: "fixed" | "variable";
  monthlyPayment: number;
};

export type MortgageAggregate = {
  totalBalance: number;
  totalMonthlyPayment: number;
  weightedRatePercent: number; // משוקלל לפי יתרות
  parts: PartAggregate[];

  // רגישות אינדיקטיבית
  variableUp1pctDeltaMonthlyPayment: number; // כמה ההחזר גדל אם כל המשתנים +1%
};

function safeNum(n: any) {
  const x = Number(n);
  return Number.isFinite(x) ? x : 0;
}

function calcPartMonthlyPayment(p: MortgagePartDraft): number {
  const principal = safeNum(p.balance);
  const years = safeNum(p.yearsRemaining);
  const annualRatePercent = safeNum(p.ratePercent);

  if (principal <= 0 || years <= 0) return 0;

  const { monthlyPayment } = calcMonthlyPaymentAnnuity({
    principal,
    annualRatePercent,
    years,
  });

  return monthlyPayment;
}

function calcPartMonthlyPaymentWithRate(p: MortgagePartDraft, ratePercent: number): number {
  const principal = safeNum(p.balance);
  const years = safeNum(p.yearsRemaining);
  const annualRatePercent = safeNum(ratePercent);

  if (principal <= 0 || years <= 0) return 0;

  const { monthlyPayment } = calcMonthlyPaymentAnnuity({
    principal,
    annualRatePercent,
    years,
  });

  return monthlyPayment;
}

export function computeMortgageAggregate(m: MortgageDraft): MortgageAggregate {
  const parts = Array.isArray(m.parts) ? m.parts : [];

  const partAgg: PartAggregate[] = parts.map((p) => {
    const mp = calcPartMonthlyPayment(p);

    return {
      partId: p.id,
      label: p.label,
      balance: safeNum(p.balance),
      ratePercent: safeNum(p.ratePercent),
      yearsRemaining: safeNum(p.yearsRemaining),
      rateType: p.rateType,
      monthlyPayment: mp,
    };
  });

  const totalBalance = partAgg.reduce((s, p) => s + p.balance, 0);
  const totalMonthlyPayment = partAgg.reduce((s, p) => s + p.monthlyPayment, 0);

  const weightedRatePercent =
    totalBalance > 0
      ? partAgg.reduce((s, p) => s + p.balance * p.ratePercent, 0) / totalBalance
      : 0;

  // רגישות: +1% על כל המשתנים (כולל פריים — אינדיקציה בלבד)
  const baseVariableMonthly = partAgg
    .filter((p) => p.rateType === "variable")
    .reduce((s, p) => s + p.monthlyPayment, 0);

  const bumpedVariableMonthly = parts
    .filter((p) => p.rateType === "variable")
    .reduce((s, p) => {
      const mp = calcPartMonthlyPaymentWithRate(p, safeNum(p.ratePercent) + 1.0);
      return s + mp;
    }, 0);

  const variableUp1pctDeltaMonthlyPayment = bumpedVariableMonthly - baseVariableMonthly;

  return {
    totalBalance,
    totalMonthlyPayment,
    weightedRatePercent,
    parts: partAgg,
    variableUp1pctDeltaMonthlyPayment,
  };
}
