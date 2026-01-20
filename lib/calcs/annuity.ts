// lib/calcs/annuity.ts
// חישובים "טהורים" (ללא React / ללא storage / ללא שוק)
// MVP: החזר חודשי לפי נוסחת שפיצר (Annuity)

export type AnnuityInput = {
  principal: number;          // יתרה/קרן (₪)
  annualRatePercent: number;  // ריבית שנתית באחוזים (למשל 5.25)
  years: number;              // מספר שנים
};

export type AnnuityResult = {
  monthlyPayment: number;     // החזר חודשי (₪)
  monthlyRate: number;        // ריבית חודשית (כמספר, למשל 0.004)
  nMonths: number;            // מספר חודשים
};

function isFiniteNumber(x: unknown): x is number {
  return typeof x === "number" && Number.isFinite(x);
}

export function validateAnnuityInput(input: AnnuityInput): string | null {
  const { principal, annualRatePercent, years } = input;

  if (!isFiniteNumber(principal) || principal <= 0) return "principal must be a positive number";
  if (!isFiniteNumber(years) || years <= 0) return "years must be a positive number";

  // ריבית יכולה להיות 0
  if (!isFiniteNumber(annualRatePercent) || annualRatePercent < 0)
    return "annualRatePercent must be a number >= 0";

  // הגבלה "שפויה" למנוע ערכים קיצוניים שמייצרים NaN/Infinity
  if (annualRatePercent > 100) return "annualRatePercent is too high";
  if (years > 50) return "years is too high";

  return null;
}

/**
 * מחשב החזר חודשי לפי נוסחת שפיצר:
 * M = P * r * (1+r)^n / ((1+r)^n - 1)
 *
 * אם ריבית = 0:
 * M = P / n
 */
export function calcMonthlyPaymentAnnuity(input: AnnuityInput): AnnuityResult {
  const err = validateAnnuityInput(input);
  if (err) throw new Error(err);

  const P = input.principal;
  const n = Math.round(input.years * 12);

  // annualRatePercent -> monthlyRate (decimal)
  const r = (input.annualRatePercent / 100) / 12;

  if (n <= 0) {
    throw new Error("nMonths must be > 0");
  }

  // ריבית 0: חלוקה פשוטה
  if (r === 0) {
    return {
      monthlyPayment: P / n,
      monthlyRate: 0,
      nMonths: n,
    };
  }

  // נוסחת שפיצר
  const pow = Math.pow(1 + r, n);
  const denom = pow - 1;

  // הגנה נוספת
  if (!Number.isFinite(pow) || !Number.isFinite(denom) || denom === 0) {
    throw new Error("invalid calculation (pow/denom)");
  }

  const M = P * r * pow / denom;

  if (!Number.isFinite(M) || M <= 0) {
    throw new Error("invalid monthly payment result");
  }

  return {
    monthlyPayment: M,
    monthlyRate: r,
    nMonths: n,
  };
}

/**
 * עזר: המרה להצגה (עיגול לש"ח)
 * לא חובה להשתמש בזה—זה רק כלי נוחות.
 */
export function roundShekels(x: number): number {
  if (!Number.isFinite(x)) return NaN;
  return Math.round(x);
}
