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
} from "@mantine/core";
import Link from "next/link";
import { loadLastMortgage, type MortgageDraft, type MortgagePartDraft } from "@/lib/storage";
import { IconBell, IconAlertTriangle, IconCheck, IconEdit } from "@tabler/icons-react";

function normalizeDate(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function parseDateSafe(iso?: string | null) {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

function daysBetween(a: Date, b: Date) {
  const ms = b.getTime() - a.getTime();
  return Math.floor(ms / (1000 * 60 * 60 * 24));
}

type AlertCard = {
  id: string;
  title: string;
  description: string;
  severity: "ok" | "info" | "warning";
  badge: string;
  badgeColor: "green" | "blue" | "orange";
  cta?: { label: string; href: string };
};

function makeResetAlert(p: MortgagePartDraft, kind: "overdue" | "soon", days: number): AlertCard {
  const base = `מסלול: ${p.label}`;
  if (kind === "overdue") {
    return {
      id: `reset_overdue_${p.id}`,
      title: "תחנת שינוי עברה",
      description: `${base}. תאריך התחנה כבר עבר (לפני ${Math.abs(
        days
      )} ימים). מומלץ לעדכן נתונים / לבצע בדיקה.`,
      severity: "warning",
      badge: "דחוף",
      badgeColor: "orange",
    };
  }
  return {
    id: `reset_soon_${p.id}`,
    title: "תחנת שינוי מתקרבת",
    description: `${base}. תחנה בעוד ${days} ימים. מומלץ לבצע בדיקה סביב תחנת השינוי.`,
    severity: "info",
    badge: "בקרוב",
    badgeColor: "blue",
  };
}

function makeMissingResetAlert(): AlertCard {
  return {
    id: "data_missing_reset",
    title: "חסר תאריך תחנה למסלול משתנה",
    description:
      "יש מסלול/ים מסוג ריבית משתנה (שאינם פריים) ללא תאריך תחנה הבא. בלי זה לא נוכל להתריע על תחנות שינוי בצורה נכונה.",
    severity: "warning",
    badge: "חסר מידע",
    badgeColor: "orange",
    cta: { label: "עדכן תאריך תחנה", href: "/mortgage/new?focus=parts" },
  };
}

function makePeriodicAlert(freq: MortgageDraft["updateFrequency"]): AlertCard {
  const label = freq === "weekly" ? "שבועית" : freq === "quarterly" ? "רבעונית" : "חודשית";
  return {
    id: "periodic_check",
    title: "תזכורת בדיקה כללית",
    description: `בחרת תדירות בדיקה ${label}. מומלץ לבצע בדיקה כללית בתדירות זו (ללא המלצה לפעולה).`,
    severity: "info",
    badge: "תזכורת",
    badgeColor: "blue",
  };
}

export default function AlertsPage() {
  const [mortgage, setMortgage] = useState<MortgageDraft | null>(null);

  useEffect(() => {
    setMortgage(loadLastMortgage());
  }, []);

  const alerts = useMemo<AlertCard[]>(() => {
    if (!mortgage) return [];

    const today = normalizeDate(new Date());
    const WINDOW_SOON = 30;

    const out: AlertCard[] = [];

    out.push(makePeriodicAlert(mortgage.updateFrequency));

    const variableNonPrime = (mortgage.parts || []).filter(
      (p) => p.rateType === "variable" && p.label !== "פריים"
    );

    let hasMissingReset = false;

    for (const p of variableNonPrime) {
      const d = parseDateSafe(p.nextResetDate);
      if (!d) {
        hasMissingReset = true;
        continue;
      }
      const dd = normalizeDate(d);
      const daysTo = daysBetween(today, dd);

      if (daysTo < 0) out.push(makeResetAlert(p, "overdue", daysTo));
      else if (daysTo <= WINDOW_SOON) out.push(makeResetAlert(p, "soon", daysTo));
    }

    if (hasMissingReset) out.push(makeMissingResetAlert());

    if (out.length === 1) {
      out.unshift({
        id: "ok_state",
        title: "הכל נראה תקין",
        description:
          "לא נמצאו תחנות שינוי קרובות/שעברו ואין חוסרים קריטיים בנתונים. עדיין מומלץ לבצע בדיקה תקופתית בהתאם לתדירות שבחרת.",
        severity: "ok",
        badge: "תקין",
        badgeColor: "green",
      });
    }

    return out;
  }, [mortgage]);

  if (!mortgage) {
    return (
      <Stack gap="md">
        <Title order={1}>התרעות</Title>
        <Alert color="gray" title="אין משכנתה שמורה">
          כדי לראות התרעות, צריך קודם ליצור משכנתה ולהזין תמהיל.
        </Alert>
        <Group>
          <Button component={Link} href="/mortgage/new">
            יצירת משכנתה
          </Button>
          <Button variant="default" component={Link} href="/mortgage/summary">
            לסיכום
          </Button>
        </Group>
      </Stack>
    );
  }

  return (
    <Stack gap="md">
      <Group justify="space-between" align="flex-start">
        <div>
          <Title order={1}>התרעות</Title>
          <Text c="dimmed">
            תזכורות סביב תחנות שינוי ובדיקות כלליות. ללא חישוב וללא ייעוץ.
          </Text>
        </div>
        <Badge variant="light">Alerts</Badge>
      </Group>

      <Group>
        <Button component={Link} href="/mortgage/summary" variant="light">
          חזרה לסיכום
        </Button>
        <Button component={Link} href="/mortgage/new" variant="default">
          עריכת משכנתה
        </Button>
      </Group>

      <Divider />

      <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
        {alerts.map((a) => {
          const icon =
            a.severity === "warning" ? (
              <IconAlertTriangle size={18} />
            ) : a.severity === "ok" ? (
              <IconCheck size={18} />
            ) : (
              <IconBell size={18} />
            );

          const iconColor = a.severity === "warning" ? "orange" : a.severity === "ok" ? "green" : "blue";

          return (
            <Card key={a.id} withBorder radius="xl" p="lg">
              <Group justify="space-between" align="flex-start">
                <Group gap="sm" align="center">
                  <ThemeIcon variant="light" radius="xl" color={iconColor}>
                    {icon}
                  </ThemeIcon>
                  <div>
                    <Title order={4}>{a.title}</Title>
                    <Text c="dimmed" size="sm">
                      {a.description}
                    </Text>
                  </div>
                </Group>

                <Badge variant="light" color={a.badgeColor}>
                  {a.badge}
                </Badge>
              </Group>

              {a.cta ? (
                <>
                  <Divider my="sm" />
                  <Button
                    component={Link}
                    href={a.cta.href}
                    variant="light"
                    leftSection={<IconEdit size={16} />}
                  >
                    {a.cta.label}
                  </Button>
                </>
              ) : null}
            </Card>
          );
        })}
      </SimpleGrid>

      <Card withBorder radius="xl" p="lg">
        <Title order={4}>הבהרה / אחריות מוגבלת</Title>
        <Text c="dimmed" size="sm">
          ההתרעות הן תזכורות לניהול מידע בלבד. הן אינן מהוות המלצה למיחזור/שינוי/פעולה.
          מומלץ להתייעץ עם גורם מקצועי לפני קבלת החלטות.
        </Text>
      </Card>
    </Stack>
  );
}
