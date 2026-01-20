// lib/calcs/amortization.ts
// לוח סילוקין למסלול יחיד (שפיצר / annuity)

import { calcMonthlyPaymentAnnuity, type AnnuityInput } from "./annuity";

export type AmortizationRow = {
  monthIndex: number;      // 1..n
  payment: number;         // החזר חודשי
  interestPart: number;    // רכיב ריבית
  principalPart: number;   // רכיב קרן
  remainingBalance: number;
};

export type AmortizationResult = {
  monthlyPayment: number;
  rows: AmortizationRow[];
  totalInterest: number;
  totalPaid: number;
};

export function buildAmortizationSchedule(
  input: AnnuityInput
): AmortizationResult {
  const { monthlyPayment, monthlyRate, nMonths } =
    calcMonthlyPaymentAnnuity(input);

  let balance = input.principal;
  let totalInterest = 0;

  const rows: AmortizationRow[] = [];

  for (let i = 1; i <= nMonths; i++) {
    const interestPart = balance * monthlyRate;
    const principalPart = monthlyPayment - interestPart;

    // הגנה: בחודש האחרון לא לעבור מתחת לאפס
    if (principalPart > balance) {
      balance = 0;
    } else {
      balance -= principalPart;
    }

    totalInterest += interestPart;

    rows.push({
      monthIndex: i,
      payment: monthlyPayment,
      interestPart,
      principalPart,
      remainingBalance: Math.max(0, balance),
    });

    if (balance <= 0) break;
  }

  return {
    monthlyPayment,
    rows,
    totalInterest,
    totalPaid: input.principal + totalInterest,
  };
}
