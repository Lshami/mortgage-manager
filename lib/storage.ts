export type MortgageUpdateFrequency = "weekly" | "monthly" | "quarterly";

export type MortgageRateType = "fixed" | "variable";

/**
 * צמודות (linked) = צמוד מדד
 * לא צמודות (unlinked) = שקלי לא צמוד
 * unknown = לא ידוע / לא מסווג (לתאימות לאחור ול"מסלולים אחרים")
 */
export type MortgageIndexation = "linked" | "unlinked" | "unknown";

export type MortgagePartDraft = {
  id: string;
  label: string; // שם מסלול (רשימה/בחירה אצלך)
  balance: number; // יתרה (₪)
  ratePercent: number; // ריבית (%)
  rateType: MortgageRateType; // קבועה/משתנה
  nextResetDate: string | null; // תאריך תחנה הבא (null לפריים/קבועה)
  yearsRemaining: number; // שנים שנותרו

  // חדש (אופציונלי כדי לא לשבור נתונים ישנים שכבר שמורים בדפדפן)
  indexation?: MortgageIndexation;
};

export type MortgageDraft = {
  id: string;
  name: string;
  amount: number; // סכום משכנתה מקורי
  years: number; // תקופת המשכנתה
  startDate: string | null; // YYYY-MM-DD או null
  updateFrequency: MortgageUpdateFrequency;
  propertyType?: string;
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
  saveMortgageDraft(draft);
}

export function loadLastMortgage(): MortgageDraft | null {
  if (typeof window === "undefined") return null;

  const raw = window.localStorage.getItem(KEY_LAST);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw);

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
