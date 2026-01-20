import type { MortgageDraft } from "@/lib/storage";

export type MarketSnapshot = {
  bankOfIsraelRatePercent?: number;

  // שני ממוצעי שוק נפרדים
  avgNewMortgageRateLinkedPercent?: number; // צמוד מדד
  avgNewMortgageRateUnlinkedPercent?: number; // לא צמוד

  fetchedAtIso?: string;
  sourceLabel?: string;
};

export type IndicatorSeverity = "info" | "attention" | "warning";

export type MortgageIndicator = {
  id: string;
  severity: IndicatorSeverity;
  title: string;
  detail: string;
};

function pct(n: number) {
  return `${n.toFixed(2)}%`;
}

function money(n: number) {
  return `₪${Math.round(n).toLocaleString()}`;
}

function isPrimeLabel(label: string) {
  return (label || "").trim() === "פריים";
}

function parseDateSafe(iso?: string | null) {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

function startOfMonth(d: Date) {
  const x = new Date(d);
  x.setDate(1);
  x.setHours(0, 0, 0, 0);
  return x;
}

function monthKey(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`; // YYYY-MM
}

function quarterKey(d: Date) {
  const y = d.getFullYear();
  const q = Math.floor(d.getMonth() / 3) + 1;
  return `${y}-Q${q}`;
}

function formatHeMonth(key: string) {
  const [yy, mm] = key.split("-");
  const y = Number(yy);
  const m = Number(mm);
  if (!Number.isFinite(y) || !Number.isFinite(m)) return key;

  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString("he-IL", { year: "numeric", month: "long" });
}

function formatHeQuarter(key: string) {
  const m = key.match(/^(\d{4})-Q([1-4])$/);
  if (!m) return key;
  const y = Number(m[1]);
  const q = Number(m[2]);
  return `רבעון ${q} · ${y}`;
}

function chooseMarketRateForMortgage(m: MortgageDraft, market?: MarketSnapshot) {
  const parts = Array.isArray(m.parts) ? m.parts : [];
  const total = parts.reduce((s, p) => s + (Number(p.balance) || 0), 0);
  if (total <= 0) return { chosen: undefined as number | undefined, mode: "none" as const };

  const linked = parts
    .filter((p: any) => (p.indexation ?? "unknown") === "linked")
    .reduce((s, p) => s + (Number(p.balance) || 0), 0);

  const unlinked = parts
    .filter((p: any) => (p.indexation ?? "unknown") === "unlinked")
    .reduce((s, p) => s + (Number(p.balance) || 0), 0);

  const linkedShare = linked / total;
  const unlinkedShare = unlinked / total;

  if (linkedShare >= 0.8) {
    return { chosen: market?.avgNewMortgageRateLinkedPercent, mode: "linked" as const };
  }
  if (unlinkedShare >= 0.8) {
    return { chosen: market?.avgNewMortgageRateUnlinkedPercent, mode: "unlinked" as const };
  }

  return { chosen: undefined as number | undefined, mode: "mixed" as const };
}

function computeResetConcentrationIndicator(mortgage: MortgageDraft): MortgageIndicator | null {
  const parts = Array.isArray(mortgage.parts) ? mortgage.parts : [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // חלון בדיקה: 12 חודשים קדימה
  const windowEnd = new Date(today);
  windowEnd.setMonth(windowEnd.getMonth() + 12);

  // מסלולים משתנים שאינם פריים + nextResetDate תקין
  const resets = parts
    .filter((p) => p.rateType === "variable" && !isPrimeLabel(p.label))
    .map((p) => parseDateSafe(p.nextResetDate))
    .filter((d): d is Date => !!d)
    .map((d) => {
      const x = new Date(d);
      x.setHours(0, 0, 0, 0);
      return x;
    })
    .filter((d) => d >= today && d <= windowEnd)
    .sort((a, b) => a.getTime() - b.getTime());

  // אם יש פחות מ-2 תחנות בשנה הקרובה — אין "ריכוז" לדבר עליו
  if (resets.length < 2) return null;

  const byMonth = new Map<string, number>();
  const byQuarter = new Map<string, number>();

  for (const d of resets) {
    const mk = monthKey(d);
    byMonth.set(mk, (byMonth.get(mk) ?? 0) + 1);

    const qk = quarterKey(d);
    byQuarter.set(qk, (byQuarter.get(qk) ?? 0) + 1);
  }

  let maxMonthCount = 0;
  let maxMonthKey: string | null = null;
  for (const [k, c] of byMonth.entries()) {
    if (c > maxMonthCount) {
      maxMonthCount = c;
      maxMonthKey = k;
    }
  }

  let maxQuarterCount = 0;
  let maxQuarterKey: string | null = null;
  for (const [k, c] of byQuarter.entries()) {
    if (c > maxQuarterCount) {
      maxQuarterCount = c;
      maxQuarterKey = k;
    }
  }

  // האם החודש הכי צפוף קרוב (בתוך 90 יום)
  let monthIsSoon = false;
  if (maxMonthKey) {
    const [yy, mm] = maxMonthKey.split("-");
    const y = Number(yy);
    const m = Number(mm);
    if (Number.isFinite(y) && Number.isFinite(m)) {
      const monthStart = startOfMonth(new Date(y, m - 1, 1));
      const diffDays = Math.floor((monthStart.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      monthIsSoon = diffDays <= 90;
    }
  }

  const monthLabel = maxMonthKey ? formatHeMonth(maxMonthKey) : null;
  const quarterLabel = maxQuarterKey ? formatHeQuarter(maxQuarterKey) : null;

  // Severity עדין: מידע → תשומת לב → אזהרה
  let severity: IndicatorSeverity = "info";
  if (maxMonthCount >= 2) severity = "attention";
  if (maxQuarterCount >= 3) severity = "attention";
  if (maxQuarterCount >= 4) severity = "warning";
  if (maxMonthCount >= 3) severity = "warning";
  if (maxMonthCount >= 2 && monthIsSoon) severity = "warning";

  const first = resets[0];
  const last = resets[resets.length - 1];

  const bullets: string[] = [];
  if (maxMonthCount >= 2 && monthLabel) bullets.push(`חודש עמוס: ${monthLabel} (${maxMonthCount} תחנות).`);
  if (maxQuarterCount >= 3 && quarterLabel)
    bullets.push(`רבעון עמוס: ${quarterLabel} (${maxQuarterCount} תחנות).`);

  const detail =
    `בשנה הקרובה זוהו ${resets.length} תחנות במסלולים משתנים (לא פריים) ` +
    `בטווח ${first.toLocaleDateString("he-IL")}–${last.toLocaleDateString("he-IL")}. ` +
    (bullets.length ? bullets.join(" ") + " " : "") +
    `מטרת האינדיקציה: לעזור לתכנן זמן/מעקב סביב תחנות.`;

  return {
    id: "reset_concentration",
    severity,
    title: "תחנות מרוכזות בתקופה קצרה (אינדיקציה)",
    detail,
  };
}

export function computeMortgageIndicators(
  mortgage: MortgageDraft,
  market?: MarketSnapshot
): MortgageIndicator[] {
  const out: MortgageIndicator[] = [];
  const parts = Array.isArray(mortgage.parts) ? mortgage.parts : [];

  const totalParts = parts.reduce((s, p) => s + (Number(p.balance) || 0), 0);
  const totalAmount = Number(mortgage.amount || 0);

  // 1) התאמת סכומים
  if (Number.isFinite(totalAmount) && totalAmount > 0) {
    const delta = Math.round(totalParts) - Math.round(totalAmount);
    if (delta !== 0) {
      out.push({
        id: "amount_mismatch",
        severity: "attention",
        title: "התמהיל לא תואם לסכום הכולל",
        detail:
          `סך היתרות במסלולים: ${money(totalParts)} · סכום משכנתה: ${money(totalAmount)}. ` +
          `פער: ${money(Math.abs(delta))} ${delta > 0 ? "(עודף במסלולים)" : "(חסר במסלולים)"} ` +
          `— כדאי ליישר לפני שמסתמכים על אינדיקציות/התרעות.`,
      });
    }
  }

  // 2) איכות נתונים: מסלול משתנה שאינו פריים בלי תאריך תחנה
  const variableNonPrimeMissingReset = parts.filter((p) => {
    const isVariable = p.rateType === "variable";
    const isPrime = isPrimeLabel(p.label);
    const hasReset = !!(p.nextResetDate && String(p.nextResetDate).trim().length > 0);
    return isVariable && !isPrime && !hasReset;
  });

  if (variableNonPrimeMissingReset.length > 0) {
    out.push({
      id: "missing_reset_dates",
      severity: "attention",
      title: "חסרים תאריכי תחנה למסלולים משתנים",
      detail:
        `נמצאו ${variableNonPrimeMissingReset.length} מסלולים משתנים (לא פריים) בלי "תאריך תחנה הבא". ` +
        `השלמה של התאריכים תשפר את הדיוק של התרעות סביב תחנות.`,
    });
  }

  // 3) ריבית משוקללת (לפי יתרות)
  const totalForRate = parts.reduce((s, p) => s + (Number(p.balance) || 0), 0);
  const weightedRate =
    totalForRate > 0
      ? parts.reduce((s, p) => s + (Number(p.balance) || 0) * (Number(p.ratePercent) || 0), 0) /
        totalForRate
      : 0;

  if (totalForRate > 0) {
    out.push({
      id: "weighted_rate",
      severity: "info",
      title: "ריבית משוקללת לפי יתרות (אינדיקציה)",
      detail: `הריבית המשוקללת בתמהיל היא ${pct(weightedRate)}. זהו מדד תיאורי להשוואה/מעקב לאורך זמן.`,
    });
  }

  // 4) משקל מסלולים משתנים
  const variableTotal = parts
    .filter((p) => p.rateType === "variable")
    .reduce((s, p) => s + (Number(p.balance) || 0), 0);
  const variableShare = totalForRate > 0 ? variableTotal / totalForRate : 0;

  if (totalForRate > 0) {
    const sharePct = (variableShare * 100).toFixed(0);
    let sev: IndicatorSeverity = "info";
    if (variableShare >= 0.7) sev = "attention";
    if (variableShare >= 0.85) sev = "warning";

    out.push({
      id: "variable_share",
      severity: sev,
      title: "חלקם של מסלולים משתנים (אינדיקציה)",
      detail:
        `מסלולים משתנים מהווים כ־${sharePct}% מהיתרות. ` +
        `ככל שהחלק גבוה יותר, התמהיל נוטה להיות רגיש יותר לשינויים בריבית.`,
    });
  }

  // 4.5) תחנות מרוכזות
  const conc = computeResetConcentrationIndicator(mortgage);
  if (conc) out.push(conc);

  // 5) פער מול ממוצע שוק – מותאם לצמוד/לא צמוד לפי התמהיל
  const pick = chooseMarketRateForMortgage(mortgage, market);

  if (pick.mode === "mixed") {
    out.push({
      id: "market_mixed",
      severity: "info",
      title: "התמהיל מעורב: צמוד וגם לא־צמוד",
      detail:
        `כדי להשוות לממוצעי שוק בצורה “תפורה”, נוח להציג השוואה נפרדת לצמוד וללא־צמוד. ` +
        `בשלב זה מוצגת אינדיקציה כללית בלבד.`,
    });
  } else if (typeof pick.chosen === "number" && Number.isFinite(pick.chosen) && totalForRate > 0) {
    const mkt = pick.chosen;
    const spread = weightedRate - mkt;

    let sev: IndicatorSeverity = "info";
    if (spread >= 1.0) sev = "attention";
    if (spread >= 2.0) sev = "warning";

    const marketLabel = pick.mode === "linked" ? "צמוד מדד" : "לא צמוד";

    out.push({
      id: "spread_vs_market_avg",
      severity: sev,
      title: `פער מול ממוצע שוק (${marketLabel}) (אינדיקציה)`,
      detail:
        `ריבית משוקללת בתמהיל: ${pct(weightedRate)} · ממוצע שוק: ${pct(mkt)}. ` +
        `פער: ${spread >= 0 ? "+" : ""}${spread.toFixed(2)} נק׳ אחוז. ` +
        `אם הפער נשאר משמעותי לאורך זמן, זה “סימן בדיקה” ניהולי בלבד.`,
    });
  }

  return out;
}
