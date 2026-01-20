"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Divider,
  Group,
  SimpleGrid,
  Stack,
  Text,
  ThemeIcon,
  Progress,
  Card,
  Title,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  clearLastMortgage,
  loadLastMortgage,
  type MortgageDraft,
  type MortgagePartDraft,
} from "@/lib/storage";
import { IconCash, IconCalendar, IconBell, IconEdit, IconTrash, IconCalculator } from "@tabler/icons-react";
import { computeMortgageIndicators, type MortgageIndicator, type MarketSnapshot } from "@/lib/indicators";
import { loadMarketSnapshot } from "@/lib/marketStorage";
import PageHeader from "../../components/ui/PageHeader";
import SectionCard from "../../components/ui/SectionCard";
import StatCard from "../../components/ui/StatCard";
import SoftDisclaimer from "../../components/ui/SoftDisclaimer";

function money(n: number) {
  return `₪${Math.round(n).toLocaleString()}`;
}

function formatDateOrDash(s: string | null | undefined) {
  if (!s) return "—";
  return s;
}

function severityBadgeColor(sev: MortgageIndicator["severity"]) {
  if (sev === "warning") return "red";
  if (sev === "attention") return "orange";
  return "blue";
}

function severityLabel(sev: MortgageIndicator["severity"]) {
  if (sev === "warning") return "אזהרה";
  if (sev === "attention") return "לתשומת לב";
  return "מידע";
}

function partLinkKind(p: MortgagePartDraft): "linked" | "unlinked" {
  const label = (p.label || "").trim();
  if (label.includes("לא צמוד")) return "unlinked";
  if (label.includes("צמוד") || label.includes("מדד")) return "linked";
  return "unlinked";
}

function calcMonthlyPayment(balance: number, annualRatePercent: number, yearsRemaining: number) {
  const P = Number(balance) || 0;
  const y = Number(yearsRemaining) || 0;
  if (!(P > 0) || !(y > 0)) return 0;

  const n = Math.max(1, Math.round(y * 12));
  const annual = Math.max(0, Number(annualRatePercent) || 0) / 100;
  const r = annual > 0 ? Math.pow(1 + annual, 1 / 12) - 1 : 0;

  if (r === 0) return P / n;

  const denom = 1 - Math.pow(1 + r, -n);
  if (denom <= 0) return 0;

  return (P * r) / denom;
}

function PartCard({ p, total }: { p: MortgagePartDraft; total: number }) {
  const share = total > 0 ? Math.min(100, Math.max(0, (p.balance / total) * 100)) : 0;
  const isPrime = (p.label || "").trim() === "פריים";
  const kindLabel = p.rateType === "fixed" ? "קבועה" : "משתנה";
  const badgeColor = p.rateType === "fixed" ? "blue" : isPrime ? "grape" : "orange";

  const linkKind = partLinkKind(p);
  const monthly = useMemo(
    () => calcMonthlyPayment(p.balance, p.ratePercent, p.yearsRemaining),
    [p.balance, p.ratePercent, p.yearsRemaining]
  );

  return (
    <Card withBorder radius="xl" p="lg">
      <Group justify="space-between" align="flex-start">
        <div>
          <Group gap="sm" align="center">
            <Title order={4}>{p.label}</Title>
            <Badge variant="light" color={badgeColor}>
              {isPrime ? "פריים" : kindLabel}
            </Badge>
            <Badge variant="light" color={linkKind === "linked" ? "teal" : "gray"}>
              {linkKind === "linked" ? "צמוד מדד" : "לא צמוד"}
            </Badge>
          </Group>

          <Text c="dimmed" size="sm" mt={4}>
            {money(p.balance)} · {share.toFixed(0)}% מהמשכנתה
          </Text>
        </div>

        <Group gap="xs">
          <ThemeIcon variant="light" radius="xl">
            <IconCalculator size={16} />
          </ThemeIcon>
          <div style={{ textAlign: "right" }}>
            <Text size="xs" c="dimmed">
              החזר חודשי משוער
            </Text>
            <Text fw={900}>{money(monthly)}</Text>
          </div>
        </Group>
      </Group>

      {linkKind === "linked" ? (
        <Text size="xs" c="dimmed" mt="xs">
          במסלולים צמודים: ההחזר מוצג ללא הצמדה למדד, ולכן עשוי להשתנות בפועל.
        </Text>
      ) : null}

      <Divider my="sm" />

      <Stack gap={8}>
        <Group justify="space-between">
          <Group gap="xs">
            <ThemeIcon variant="light" radius="xl">
              <IconCash size={16} />
            </ThemeIcon>
            <Text size="sm" c="dimmed">
              יתרה
            </Text>
          </Group>
          <Text fw={700}>{money(p.balance)}</Text>
        </Group>

        <Group justify="space-between">
          <Group gap="xs">
            <ThemeIcon variant="light" radius="xl">
              <IconCalendar size={16} />
            </ThemeIcon>
            <Text size="sm" c="dimmed">
              תחנה הבאה
            </Text>
          </Group>
          <Text fw={700}>{p.nextResetDate || "—"}</Text>
        </Group>

        <Text size="xs" c="dimmed" mt={6}>
          חלק יחסי מהמשכנתה
        </Text>
        <Progress value={share} />

        <Text size="xs" c="dimmed">
          ריבית: <b>{p.ratePercent}%</b> · שנים שנותרו: <b>{p.yearsRemaining}</b>
        </Text>
      </Stack>
    </Card>
  );
}

export default function MortgageSummaryPage() {
  const router = useRouter();
  const [mortgage, setMortgage] = useState<MortgageDraft | null>(null);
  const [market, setMarket] = useState<MarketSnapshot | null>(null);

  useEffect(() => {
    const m = loadLastMortgage();
    setMortgage(m);

    const ms = loadMarketSnapshot();
    setMarket(ms);

    function onStorage() {
      const next = loadMarketSnapshot();
      setMarket(next);
    }

    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", onStorage);

    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", onStorage);
    };
  }, []);

  const totalParts = useMemo(() => {
    if (!mortgage?.parts) return 0;
    return mortgage.parts.reduce((s, p) => s + (Number(p.balance) || 0), 0);
  }, [mortgage]);

  const totalAmount = useMemo(() => {
    const a = Number(mortgage?.amount || 0);
    return Number.isFinite(a) ? a : 0;
  }, [mortgage]);

  const amountsMatch = useMemo(() => {
    if (!totalAmount) return false;
    return Math.round(totalParts) === Math.round(totalAmount);
  }, [totalParts, totalAmount]);

  const indicators = useMemo(() => {
    if (!mortgage) return [];
    return computeMortgageIndicators(mortgage, market ?? undefined);
  }, [mortgage, market]);

  const monthlyTotals = useMemo(() => {
    if (!mortgage?.parts?.length) return { totalMonthly: 0, linkedMonthly: 0, unlinkedMonthly: 0 };

    let totalMonthly = 0;
    let linkedMonthly = 0;
    let unlinkedMonthly = 0;

    for (const p of mortgage.parts) {
      const m = calcMonthlyPayment(p.balance, p.ratePercent, p.yearsRemaining);
      totalMonthly += m;
      const kind = partLinkKind(p);
      if (kind === "linked") linkedMonthly += m;
      else unlinkedMonthly += m;
    }

    return { totalMonthly, linkedMonthly, unlinkedMonthly };
  }, [mortgage]);

  const hasAnyLinked = useMemo(() => {
    if (!mortgage?.parts?.length) return false;
    return mortgage.parts.some((p) => partLinkKind(p) === "linked");
  }, [mortgage]);

  function handleDelete() {
    clearLastMortgage();
    notifications.show({
      title: "נמחק",
      message: "המשכנתה נמחקה מהדפדפן.",
      color: "green",
    });
    setMortgage(null);
    router.push("/");
  }

  if (!mortgage) {
    return (
      <Stack gap="md">
        <PageHeader title="סיכום משכנתה" subtitle="אין משכנתה שמורה כרגע." />

        <Alert color="gray" title="אין משכנתה שמורה">
          לא נמצאה משכנתה שמורה בדפדפן. צור משכנתה חדשה כדי לראות סיכום.
        </Alert>

        <Group>
          <Button component={Link} href="/mortgage/new">
            יצירת משכנתה
          </Button>
          <Button variant="default" component={Link} href="/">
            חזרה לבית
          </Button>
        </Group>
      </Stack>
    );
  }

  return (
    <Stack gap="lg">
      <PageHeader
        title="סיכום משכנתה"
        subtitle="תצוגה + אינדיקציות לניהול ומעקב. אינו מחליף ייעוץ מקצועי."
        rightBadge={<Badge variant="light">Summary</Badge>}
      />

      {!amountsMatch ? (
        <Alert color="orange" title="שימו לב: התמהיל לא תואם לסכום">
          סך היתרות במסלולים הוא <b>{money(totalParts)}</b> אבל סכום המשכנתה הוא{" "}
          <b>{money(totalAmount)}</b>. מומלץ לחזור לעריכה ולתקן.
        </Alert>
      ) : null}

      <SectionCard
        title="תשלומים"
        subtitle="חישוב תיאורי לפי יתרה, ריבית ושנים שנותרו (אמורטיזציה סטנדרטית)."
        right={<Badge variant="light">אינדיקטיבי</Badge>}
      >
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
          <StatCard label="סה״כ לא צמודים" value={money(monthlyTotals.unlinkedMonthly)} />
          <StatCard label="סה״כ צמודים (ללא הצמדה)" value={money(monthlyTotals.linkedMonthly)} />
          <StatCard label="סה״כ חודשי משוער" value={money(monthlyTotals.totalMonthly)} />
        </SimpleGrid>

        {hasAnyLinked ? (
          <Alert color="gray" title="מסלולים צמודים למדד" mt="md">
            במסלולים צמודים: ההחזר מוצג ללא הצמדה למדד, ולכן עשוי להשתנות בפועל.
          </Alert>
        ) : null}
      </SectionCard>

      <SectionCard
        title="אינדיקציות"
        subtitle="איתותים כלליים על איכות נתונים ותמונה תיאורית (לא המלצה לפעולה)."
        right={<Badge variant="light">Insights</Badge>}
      >
        {indicators.length ? (
          <Stack gap="sm">
            {indicators.map((x) => (
              <Card key={x.id} withBorder radius="lg" p="md">
                <Group justify="space-between" align="flex-start">
                  <div>
                    <Text fw={800}>{x.title}</Text>
                    <Text c="dimmed" size="sm" mt={4}>
                      {x.detail}
                    </Text>
                  </div>
                  <Badge color={severityBadgeColor(x.severity)} variant="light">
                    {severityLabel(x.severity)}
                  </Badge>
                </Group>
              </Card>
            ))}
          </Stack>
        ) : (
          <Alert color="gray" title="אין אינדיקציות כרגע">
            לא זוהו אינדיקציות מיוחדות על סמך הנתונים שנשמרו.
          </Alert>
        )}
      </SectionCard>

      <SectionCard title="פרטים כלליים" subtitle="נשמר מקומית בדפדפן." right={<Badge variant="light">נתונים</Badge>}>
        <Group justify="space-between" align="flex-start" mb="sm">
          <div>
            <Title order={3}>{mortgage.name || "משכנתה"}</Title>
            <Text c="dimmed" size="sm">
              ניהול ומעקב · אינו מחליף ייעוץ מקצועי
            </Text>
          </div>

          <Group gap="sm">
            <Button variant="light" leftSection={<IconBell size={16} />} component={Link} href="/alerts">
              להתרעות
            </Button>
            <Button variant="default" leftSection={<IconEdit size={16} />} component={Link} href="/mortgage/new">
              עריכה
            </Button>
            <Button color="red" variant="default" leftSection={<IconTrash size={16} />} onClick={handleDelete}>
              מחיקה
            </Button>
          </Group>
        </Group>

        <Divider my="sm" />

        <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="md">
          <StatCard label="סכום משכנתה" value={money(totalAmount)} />
          <StatCard label="תקופה (שנים)" value={mortgage.years || "—"} />
          <StatCard label="תאריך התחלה" value={formatDateOrDash(mortgage.startDate)} />
          <StatCard
            label="תדירות בדיקה"
            value={
              mortgage.updateFrequency === "weekly"
                ? "שבועי"
                : mortgage.updateFrequency === "quarterly"
                ? "רבעוני"
                : "חודשי"
            }
          />
        </SimpleGrid>
      </SectionCard>

      <Group justify="space-between" align="center">
        <div>
          <Title order={2}>תמהיל (מסלולים)</Title>
          <Text c="dimmed" size="sm">
            סך היתרות במסלולים: <b>{money(totalParts)}</b>
          </Text>
        </div>
        <Badge color={amountsMatch ? "green" : "orange"} variant="light">
          {amountsMatch ? "תואם לסכום" : "לא תואם"}
        </Badge>
      </Group>

      {mortgage.parts?.length ? (
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
          {mortgage.parts.map((p) => (
            <PartCard key={p.id} p={p} total={totalAmount} />
          ))}
        </SimpleGrid>
      ) : (
        <Alert color="gray" title="אין מסלולים">
          לא הוזנו מסלולים בתמהיל.
        </Alert>
      )}

      <SoftDisclaimer />
    </Stack>
  );
}
