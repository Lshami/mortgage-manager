"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Divider,
  Group,
  SimpleGrid,
  Stack,
  Text,
  Title,
  ThemeIcon,
  Progress,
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
import { IconCash, IconCalendar, IconBell, IconEdit, IconTrash } from "@tabler/icons-react";

function money(n: number) {
  return `₪${Math.round(n).toLocaleString()}`;
}

function formatDateOrDash(s: string | null | undefined) {
  if (!s) return "—";
  return s;
}

function PartCard({
  p,
  total,
}: {
  p: MortgagePartDraft;
  total: number;
}) {
  const share = total > 0 ? Math.min(100, Math.max(0, (p.balance / total) * 100)) : 0;
  const isPrime = p.label === "פריים";
  const kindLabel = p.rateType === "fixed" ? "קבועה" : "משתנה";
  const badgeColor = p.rateType === "fixed" ? "blue" : isPrime ? "grape" : "orange";

  return (
    <Card withBorder radius="xl" p="lg">
      <Group justify="space-between" align="flex-start">
        <div>
          <Group gap="sm" align="center">
            <Title order={4}>{p.label}</Title>
            <Badge variant="light" color={badgeColor}>
              {isPrime ? "פריים" : kindLabel}
            </Badge>
          </Group>
          <Text c="dimmed" size="sm" mt={4}>
            {money(p.balance)} · {share.toFixed(0)}% מהמשכנתה
          </Text>
        </div>
      </Group>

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

  useEffect(() => {
    const m = loadLastMortgage();
    setMortgage(m);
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

  function handleDelete() {
    clearLastMortgage();
    notifications.show({
      title: "נמחק",
      message: "הטיוטה/המשכנתה נשמחקה מהדפדפן.",
      color: "green",
    });
    setMortgage(null);
    router.push("/");
  }

  if (!mortgage) {
    return (
      <Stack gap="md">
        <Title order={1}>סיכום משכנתה</Title>

        <Alert color="gray" title="אין משכנתה שמורה">
          לא נמצאה טיוטה/משכנתה שמורה בדפדפן. צור משכנתה חדשה כדי לראות סיכום.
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
    <Stack gap="md">
      <Group justify="space-between" align="flex-start">
        <div>
          <Title order={1}>סיכום משכנתה (MVP)</Title>
          <Text c="dimmed">תצוגה + תזכורות חכמות (ללא חישוב וללא ייעוץ).</Text>
        </div>
        <Badge variant="light">Summary</Badge>
      </Group>

      {!amountsMatch ? (
        <Alert color="orange" title="שימו לב: התמהיל לא תואם לסכום">
          סך היתרות במסלולים הוא <b>{money(totalParts)}</b> אבל סכום המשכנתה הוא{" "}
          <b>{money(totalAmount)}</b>. מומלץ לחזור לעריכה ולתקן.
        </Alert>
      ) : null}

      {/* כרטיס פרטים כלליים */}
      <Card withBorder radius="xl" p="lg">
        <Group justify="space-between" align="flex-start">
          <div>
            <Title order={3}>{mortgage.name || "משכנתה"}</Title>
            <Text c="dimmed" size="sm">
              נשמר מקומית בדפדפן
            </Text>
          </div>

          <Group gap="sm">
            <Button
              variant="light"
              leftSection={<IconBell size={16} />}
              component={Link}
              href="/alerts"
            >
              להתרעות
            </Button>
            <Button
              variant="default"
              leftSection={<IconEdit size={16} />}
              component={Link}
              href="/mortgage/new"
            >
              עריכה
            </Button>
            <Button
              color="red"
              variant="default"
              leftSection={<IconTrash size={16} />}
              onClick={handleDelete}
            >
              מחיקה
            </Button>
          </Group>
        </Group>

        <Divider my="sm" />

        <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="md">
          <Card withBorder radius="xl" p="md">
            <Text c="dimmed" size="sm">
              סכום משכנתה
            </Text>
            <Title order={3}>{money(totalAmount)}</Title>
          </Card>

          <Card withBorder radius="xl" p="md">
            <Text c="dimmed" size="sm">
              תקופה (שנים)
            </Text>
            <Title order={3}>{mortgage.years || "—"}</Title>
          </Card>

          <Card withBorder radius="xl" p="md">
            <Text c="dimmed" size="sm">
              תאריך התחלה
            </Text>
            <Title order={3}>{formatDateOrDash(mortgage.startDate)}</Title>
          </Card>

          <Card withBorder radius="xl" p="md">
            <Text c="dimmed" size="sm">
              תדירות בדיקה
            </Text>
            <Title order={3}>
              {mortgage.updateFrequency === "weekly"
                ? "שבועי"
                : mortgage.updateFrequency === "quarterly"
                ? "רבעוני"
                : "חודשי"}
            </Title>
          </Card>
        </SimpleGrid>
      </Card>

      {/* כותרת תמהיל */}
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

      {/* דיסקליימר */}
      <Card withBorder radius="xl" p="lg">
        <Title order={4}>הבהרה / אחריות מוגבלת</Title>
        <Text c="dimmed" size="sm">
          המידע באפליקציה הוא מידע כללי בלבד ואינו מהווה ייעוץ משכנתאות/פיננסי/משפטי.
          ההחלטות באחריות המשתמש/ת בלבד. מומלץ להתייעץ עם גורם מקצועי לפני פעולה.
        </Text>
      </Card>
    </Stack>
  );
}
