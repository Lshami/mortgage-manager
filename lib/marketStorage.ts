import type { MarketSnapshot } from "@/lib/indicators";

const KEY = "mm_market_snapshot_v1";

function isObject(v: unknown): v is Record<string, any> {
  return typeof v === "object" && v !== null;
}

export function saveMarketSnapshot(s: MarketSnapshot) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(s));
}

export function loadMarketSnapshot(): MarketSnapshot | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(KEY);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw);
    if (!isObject(parsed)) return null;

    // ולידציה מינימלית שלא יפיל את האפליקציה אם פורמט ישן נשמר
    return {
      bankOfIsraelRatePercent:
        typeof parsed.bankOfIsraelRatePercent === "number"
          ? parsed.bankOfIsraelRatePercent
          : undefined,

      avgNewMortgageRateLinkedPercent:
        typeof parsed.avgNewMortgageRateLinkedPercent === "number"
          ? parsed.avgNewMortgageRateLinkedPercent
          : undefined,

      avgNewMortgageRateUnlinkedPercent:
        typeof parsed.avgNewMortgageRateUnlinkedPercent === "number"
          ? parsed.avgNewMortgageRateUnlinkedPercent
          : undefined,

      fetchedAtIso: typeof parsed.fetchedAtIso === "string" ? parsed.fetchedAtIso : undefined,
      sourceLabel: typeof parsed.sourceLabel === "string" ? parsed.sourceLabel : undefined,
    };
  } catch {
    return null;
  }
}

export function clearMarketSnapshot() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(KEY);
}
