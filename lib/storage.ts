export type MortgageUpdateFrequency = "weekly" | "monthly" | "quarterly";

export type MortgageRateType = "fixed" | "variable";

export type MortgagePartDraft = {
  id: string;
  label: string; // שם מסלול (רשימה/בחירה אצלך)
  balance: number; // יתרה (₪)
  ratePercent: number; // ריבית (%)
  rateType: MortgageRateType; // קבועה/משתנה
  nextResetDate: string | null; // תאריך תחנה הבא (null לפריים)
  yearsRemaining: number; // שנים שנותרו
};

export type MortgageDraft = {
  id: string;
  name: string;
  amount: number; // סכום משכנתה מקורי
  years: number; // תקופת המשכנתה
  startDate: string | null; // YYYY-MM-DD או null
  updateFrequency: MortgageUpdateFrequency;
  propertyType?: string; // אופציונלי (אם קיים אצלך)
  parts: MortgagePartDraft[];
};

const KEY_LAST = "mm_last_mortgage_v1";

function isObject(v: unknown): v is Record<string, any> {
  return typeof v === "object" && v !== null;
}

export function saveMortgageDraft(draft: MortgageDraft) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY_LAST, JSON.stringify(draft));
}

export function saveLastMortgage(draft: MortgageDraft) {
  // תאימות לאחור אם קראת לזה קודם בשם אחר
  saveMortgageDraft(draft);
}

export function loadLastMortgage(): MortgageDraft | null {
  if (typeof window === "undefined") return null;

  const raw = window.localStorage.getItem(KEY_LAST);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw);

    // ולידציה מינימלית כדי לא לקרוס
    if (!isObject(parsed)) return null;
    if (!Array.isArray(parsed.parts)) parsed.parts = [];

    return parsed as MortgageDraft;
  } catch {
    return null;
  }
}

export function clearLastMortgage() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(KEY_LAST);
}
