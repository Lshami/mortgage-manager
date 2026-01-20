export type BoiAvgMortgageResponse = {
  kind: "linked" | "unlinked";
  sourceUrl: string;
  asOf: string;
  avgRatePercent: number;
};

export async function fetchBoiAvgNewMortgage(kind: "linked" | "unlinked") {
  const res = await fetch(`/api/boi/mortgage-avg?kind=${encodeURIComponent(kind)}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    const t = await res.text().catch(() => "");
    throw new Error(`Failed (${res.status}): ${t || "unknown"}`);
  }
  return (await res.json()) as BoiAvgMortgageResponse;
}
