"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Card,
  Stack,
  Title,
  Text,
  Badge,
  Loader,
  Group,
  Button,
  Divider,
} from "@mantine/core";
import InfoTip from "../../components/InfoTip";
import { fetchBoiBaseInterest, type BoiInterestResponse } from "../../lib/market/boi";
import { getCachedEnvelope, setCached, type CacheEnvelope } from "../../lib/market/cache";
import { loadMarketSnapshot, saveMarketSnapshot, clearMarketSnapshot } from "../../lib/marketStorage";
import type { MarketSnapshot } from "../../lib/indicators";

const CACHE_KEY = "mm_market_boi_interest_v1";
const TTL_MS = 6 * 60 * 60 * 1000; // 6 שעות

type AvgKind = "linked" | "unlinked";
type AvgMortgageRateResponse = {
  kind: AvgKind;
  avgRatePercent: number;
  asOf: string | null;
  sourceUrl: string;
};

function formatTimeAgo(msAgo: number) {
  const sec = Math.floor(msAgo / 1000);
  const min = Math.floor(sec / 60);
  const hr = Math.floor(min / 60);
  const day = Math.floor(hr / 24);

  if (sec < 60) return "לפני פחות מדקה";
  if (min < 60) return `לפני ${min} דקות`;
  if (hr < 24) return `לפני ${hr} שעות`;
  return `לפני ${day} ימים`;
}

function formatSnapshotMeta(snapshot: MarketSnapshot | null) {
  if (!snapshot?.fetchedAtIso) return null;
  const t = new Date(snapshot.fetchedAtIso);
  if (Number.isNaN(t.getTime())) return null;
  return t.toLocaleString("he-IL");
}

async function fetchAvgNewMortgageRate(kind: AvgKind): Promise<AvgMortgageRateResponse> {
  const res = await fetch(`/api/boi/mortgage-avg?kind=${kind}`, { cache: "no-store" });
  const json = await res.json().catch(() => null);

  if (!res.ok) {
    const msg =
      json && typeof json === "object" && "error" in json ? String((json as any).error) : "Unknown error";
    throw new Error(`Failed (${res.status}): ${msg}`);
  }

  if (!json || typeof json !== "object") {
    throw new Error("Invalid response from server");
  }

  return json as AvgMortgageRateResponse;
}

export default function MarketPage() {
  const [env, setEnv] = useState<CacheEnvelope<BoiInterestResponse> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  // Snapshot לשימוש בסיכום (אינדיקציות)
  const [snapshot, setSnapshot] = useState<MarketSnapshot | null>(null);

  // סטטוס משיכה של הממוצעים
  const [avgLinked, setAvgLinked] = useState<AvgMortgageRateResponse | null>(null);
  const [avgUnlinked, setAvgUnlinked] = useState<AvgMortgageRateResponse | null>(null);
  const [avgLoading, setAvgLoading] = useState(false);

  const updatedText = useMemo(() => {
    if (!env) return null;
    const msAgo = Date.now() - env.storedAt;
    const ago = formatTimeAgo(msAgo);
    const at = new Date(env.storedAt).toLocaleString("he-IL");
    return `${ago} (נשמר בקאש: ${at})`;
  }, [env]);

  function loadFromCache() {
    const cachedEnv = getCachedEnvelope<BoiInterestResponse>(CACHE_KEY);
    if (cachedEnv) setEnv(cachedEnv);
    return cachedEnv;
  }

  function upsertSnapshot(patch: Partial<MarketSnapshot>) {
    const next: MarketSnapshot = {
      ...(snapshot ?? {}),
      ...patch,
      fetchedAtIso: new Date().toISOString(),
      sourceLabel: "בנק ישראל",
    };
    setSnapshot(next);
    saveMarketSnapshot(next);
  }

  async function refreshBoiRate() {
    try {
      const d = await fetchBoiBaseInterest();
      setCached(CACHE_KEY, d, TTL_MS);
      const freshEnv = loadFromCache();
      setEnv(freshEnv ?? { storedAt: Date.now(), ttlMs: TTL_MS, value: d });

      // ✅ שמירה ל-Snapshot: ריבית בנק ישראל
      upsertSnapshot({ bankOfIsraelRatePercent: d.currentInterest });
    } catch (e: unknown) {
      throw e;
    }
  }

  async function refreshAvgRates() {
    setAvgLoading(true);
    try {
      const [linked, unlinked] = await Promise.all([
        fetchAvgNewMortgageRate("linked"),
        fetchAvgNewMortgageRate("unlinked"),
      ]);

      setAvgLinked(linked);
      setAvgUnlinked(unlinked);

      // ✅ שמירה ל-Snapshot: שני ממוצעי השוק
      upsertSnapshot({
        avgNewMortgageRateLinkedPercent: linked.avgRatePercent,
        avgNewMortgageRateUnlinkedPercent: unlinked.avgRatePercent,
      });
    } finally {
      setAvgLoading(false);
    }
  }

  async function refreshAll() {
    setRefreshing(true);
    setError(null);

    try {
      await refreshBoiRate();
      await refreshAvgRates();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    // 1) טען Snapshot קיים (אם יש)
    const ms = loadMarketSnapshot();
    setSnapshot(ms ?? null);

    // 2) טען מהקאש של ריבית בנק ישראל (אם יש)
    const cachedEnv = loadFromCache();

    // 3) אם חסר משהו — רענון מלא
    const missingBoi = !cachedEnv;
    const missingAvg =
      !ms?.avgNewMortgageRateLinkedPercent || !ms?.avgNewMortgageRateUnlinkedPercent;

    if (missingBoi || missingAvg) {
      refreshAll();
      return;
    }

    // אם יש snapshot מלא, נציג גם “מצב” במשתנים מקומיים (לא חובה)
    // כדי שהמשתמש יראה ערכים בלי לחכות למשיכה.
    setAvgLinked({
      kind: "linked",
      avgRatePercent: ms.avgNewMortgageRateLinkedPercent,
      asOf: null,
      sourceUrl: "https://www.boi.org.il/boi_files/Pikuah/pribmash.xls",
    });
    setAvgUnlinked({
      kind: "unlinked",
      avgRatePercent: ms.avgNewMortgageRateUnlinkedPercent,
      asOf: null,
      sourceUrl: "https://www.boi.org.il/boi_files/Pikuah/mashfix.xls",
    });

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const data = env?.value ?? null;
  const snapshotMeta = useMemo(() => formatSnapshotMeta(snapshot), [snapshot]);

  function handleClearSnapshot() {
    clearMarketSnapshot();
    setSnapshot(null);
    setAvgLinked(null);
    setAvgUnlinked(null);
  }

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="center">
        <Title order={2}>שוק</Title>
        <Button variant="light" loading={refreshing} onClick={refreshAll}>
          רענן נתוני שוק
        </Button>
      </Group>

      {/* 1) ריבית בנק ישראל */}
      <Card withBorder>
        <Stack gap="xs">
          <Group justify="space-between" align="center">
            <Group gap={6}>
              <Title order={4}>ריבית בנק ישראל</Title>
              <InfoTip
                label="הריבית שקובע בנק ישראל למשק. משפיעה על סביבת הריביות הכללית, אך אינה ריבית משכנתה בפועל."
                width={240}
              />
            </Group>

            <Badge variant="light" color="gray">
              נמשך אוטומטית
            </Badge>
          </Group>

          {!data && !error && <Loader size="sm" />}
          {error && <Text c="red">שגיאה: {error}</Text>}

          {data && (
            <>
              <Text size="xl" fw={800}>
                {data.currentInterest.toFixed(2)}%
              </Text>

              {updatedText && (
                <Text size="sm" c="dimmed">
                  {updatedText}
                </Text>
              )}

              {data.nextInterestDate && (
                <Text size="sm" c="dimmed">
                  מועד עדכון/החלטה הבא:{" "}
                  {new Date(data.nextInterestDate).toLocaleDateString("he-IL")}
                </Text>
              )}
            </>
          )}

          <Badge variant="light" color="gray">
            מקור: בנק ישראל · מידע אינדיקטיבי בלבד
          </Badge>

          <Text size="sm" c="dimmed">
            הערך נשמר אוטומטית לשימוש ב״אינדיקציות״ בעמוד הסיכום.
          </Text>
        </Stack>
      </Card>

      {/* 2) ריבית ממוצעת על משכנתאות חדשות (שני סוגים) */}
      <Card withBorder>
        <Stack gap="xs">
          <Group justify="space-between" align="flex-start">
            <Group gap={6}>
              <Title order={4}>ריבית ממוצעת על משכנתאות חדשות</Title>
              <InfoTip
                label="ריבית אפקטיבית שנתית ממוצעת על משכנתה חדשה שניתנה בפועל במערכת הבנקאית. זה נתון שוק כללי, לא ריבית אישית."
                width={270}
              />
            </Group>

            <Badge variant="light" color="gray">
              נמשך אוטומטית (צמוד + לא צמוד)
            </Badge>
          </Group>

          <Text size="sm" c="dimmed">
            האפליקציה מושכת אוטומטית שני ממוצעים: צמוד מדד וגם לא־צמוד. בעמוד הסיכום תוצג ההתאמה לפי התמהיל שהזנת.
          </Text>

          <Divider my="xs" />

          {avgLoading && !avgLinked && !avgUnlinked ? <Loader size="sm" /> : null}

          <Group gap="sm">
            <Badge variant="light">
              צמוד מדד:{" "}
              {avgLinked ? `${avgLinked.avgRatePercent.toFixed(2)}%` : "—"}
            </Badge>

            <Badge variant="light">
              לא צמוד:{" "}
              {avgUnlinked ? `${avgUnlinked.avgRatePercent.toFixed(2)}%` : "—"}
            </Badge>
          </Group>

          <Group gap="sm" mt="xs">
            <Button
              component="a"
              href="https://www.boi.org.il/boi_files/Pikuah/pribmash.xls"
              target="_blank"
              rel="noreferrer"
              variant="light"
              size="xs"
            >
              קובץ רשמי (צמוד)
            </Button>

            <Button
              component="a"
              href="https://www.boi.org.il/boi_files/Pikuah/mashfix.xls"
              target="_blank"
              rel="noreferrer"
              variant="light"
              size="xs"
            >
              קובץ רשמי (לא צמוד)
            </Button>
          </Group>

          <Badge variant="light" color="gray">
            מקור: בנק ישראל · מידע אינדיקטיבי בלבד
          </Badge>
        </Stack>
      </Card>

      {/* 3) מצב Snapshot (שימוש בסיכום) */}
      <Card withBorder>
        <Stack gap="xs">
          <Group justify="space-between" align="center">
            <Title order={4}>סטטוס נתוני שוק לאינדיקציות</Title>
            <Button variant="subtle" color="red" size="xs" onClick={handleClearSnapshot}>
              איפוס נתוני שוק
            </Button>
          </Group>

          {snapshot ? (
            <>
              <Text size="sm" c="dimmed">
                נשמרו נתוני שוק לשימוש בעמוד הסיכום.
              </Text>

              <Group gap="sm">
                <Badge variant="light">
                  ריבית בנק ישראל:{" "}
                  {snapshot.bankOfIsraelRatePercent !== undefined
                    ? `${snapshot.bankOfIsraelRatePercent.toFixed(2)}%`
                    : "—"}
                </Badge>

                <Badge variant="light">
                  ממוצע צמוד:{" "}
                  {snapshot.avgNewMortgageRateLinkedPercent !== undefined
                    ? `${snapshot.avgNewMortgageRateLinkedPercent.toFixed(2)}%`
                    : "—"}
                </Badge>

                <Badge variant="light">
                  ממוצע לא צמוד:{" "}
                  {snapshot.avgNewMortgageRateUnlinkedPercent !== undefined
                    ? `${snapshot.avgNewMortgageRateUnlinkedPercent.toFixed(2)}%`
                    : "—"}
                </Badge>
              </Group>

              {snapshotMeta ? (
                <Text size="sm" c="dimmed">
                  עודכן לאחרונה: {snapshotMeta}
                </Text>
              ) : null}

              <Text size="sm" c="dimmed">
                הנתונים משמשים כאינדיקציה כללית בלבד, ואינם מחליפים בדיקה מקצועית.
              </Text>
            </>
          ) : (
            <Text size="sm" c="dimmed">
              עדיין לא נשמר Snapshot של שוק. לחץ על “רענן נתוני שוק”.
            </Text>
          )}
        </Stack>
      </Card>

      {/* 4) הערה חשובה */}
      <Card withBorder>
        <Stack gap="xs">
          <Title order={4}>הערה חשובה</Title>
          <Text size="sm" c="dimmed">
            הנתונים במסך זה מוצגים כאינדיקציה כללית לשוק בלבד. הם יכולים להזין את ״אינדיקציות״ בעמוד הסיכום,
            אך אינם מהווים ייעוץ או המלצה לפעולה.
          </Text>
        </Stack>
      </Card>
    </Stack>
  );
}
