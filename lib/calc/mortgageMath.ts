import type { MortgageDraft, MortgagePartDraft } from "@/lib/storage";

export type PartCalc = {
  partId: string;
  label: string;
  balance: number;
  ratePercent: number;
  yearsRemaining: number;

  monthsRemaining: number;
  monthlyPayment: number; // תשלום חודשי משוער
  totalInterestRemaining: number; // ריבית משוערת שתשולם עד סוף התקופה (בהנחת ריבית קבועה)
};

export type MortgageCalc = {
  totalMonthlyPayment: number;
  totalInterestRemaining: number;
  parts: PartCalc[];
};

/**
 * תשלום חודשי לפי נוסחת אנונה (שפיצר), בהנחה:
 * - P = יתרה נוכחית
 * - r = ריבית חודשית (שנתית/12)
 * - n = מספר חודשים שנותרו
 *
 * אם r=0 => תשלום = P/n
 */
export function calcMonthlyPayment(P: number, annualRatePercent: number, months: number): number {
  const principal = Number(P);
  const n = Math.floor(Number(months));

  if (!Number.isFinite(principal) || principal <= 0) return 0;
  if (!Number.isFinite(n) || n <= 0) return 0;

  const annual = Number(annualRatePercent);
  if (!Number.isFinite(annual) || annual < 0) return 0;

  const r = (annual / 100) / 12;

  if (r === 0) return principal / n;

  const pow = Math.pow(1 + r, -n);
  const payment = principal * (r / (1 - pow));

  return Number.isFinite(payment) ? payment : 0;
}

export function calcPart(part: MortgagePartDraft): PartCalc {
  const balance = Number(part.balance || 0);
  const ratePercent = Number(part.ratePercent || 0);
  const yearsRemaining = Number(part.yearsRemaining || 0);

  const monthsRemaining = Math.max(0, Math.round(yearsRemaining * 12));

  const monthlyPayment = calcMonthlyPayment(balance, ratePercent, monthsRemaining);

  // ריבית משוערת: תשלום חודשי * חודשים - קרן
  // (בהנחה שהריבית לא משתנה)
  const totalInterestRemaining =
    monthsRemaining > 0 ? Math.max(0, monthlyPayment * monthsRemaining - balance) : 0;

  return {
    partId: part.id,
    label: part.label,
    balance,
    ratePercent,
    yearsRemaining,
    monthsRemaining,
    monthlyPayment,
    totalInterestRemaining,
  };
}

export function computeMortgageCalc(m: MortgageDraft): MortgageCalc {
  const parts = Array.isArray(m.parts) ? m.parts : [];

  const partCalcs = parts.map(calcPart);

  const totalMonthlyPayment = partCalcs.reduce((s, p) => s + (Number(p.monthlyPayment) || 0), 0);
  const totalInterestRemaining = partCalcs.reduce(
    (s, p) => s + (Number(p.totalInterestRemaining) || 0),
    0
  );

  return {
    totalMonthlyPayment,
    totalInterestRemaining,
    parts: partCalcs,
  };
}
