"use client";

import { useEffect, useMemo, useState } from "react";
import { Alert, Badge, Button, Card, Divider, Group, Stack, Text, Title } from "@mantine/core";
import PageHeader from "../components/ui/PageHeader";
import SectionCard from "../components/ui/SectionCard";
import SoftDisclaimer from "../components/ui/SoftDisclaimer";
import { loadLastMortgage, type MortgageDraft } from "@/lib/storage";

const ALERT_STATE_KEY = "mm_alert_state_v1";

type AlertState = {
  dismissedAt?: string;
  snoozedUntil?: string; // ISO date
};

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

function loadAlertState(): Record<string, AlertState> {
  try {
    const raw = window.localStorage.getItem(ALERT_STATE_KEY);
    if (!raw) return {};
    const obj = JSON.parse(raw);
    if (!obj || typeof obj !== "object") return {};
    return obj;
  } catch {
    return {};
  }
}

function saveAlertState(state: Record<string, AlertState>) {
  window.localStorage.setItem(ALERT_STATE_KEY, JSON.stringify(state));
}

function isHiddenByState(alertId: string, state: Record<string, AlertState>, today: Date) {
  const s = state[alertId];
  if (!s) return false;
  if (s.dismissedAt) return true;
  if (s.snoozedUntil) {
    const until = parseDateSafe(s.snoozedUntil);
    if (until && normalizeDate(until).getTime() > today.getTime()) return true;
  }
  return false;
}

type UiAlert = {
  id: string;
  title: string;
  detail: string;
  kind: "info" | "attention" | "warning";
};

function computeAlerts(m: MortgageDraft): UiAlert[] {
  const today = normalizeDate(new Date());
  const out: UiAlert[] = [];

  // periodic check
  const sd = parseDateSafe(m.startDate);
  if (!sd) {
    out.push({
      id: "data_startDate_invalid",
      title: "חסר תאריך התחלה",
      detail: "כדי להפיק תזכורות תקופתיות בצורה מדויקת, מומלץ להוסיף תאריך התחלה (אופציונלי).",
      kind: "info",
    });
  } else {
    out.push({
      id: `reminder_periodic_${m.updateFrequency}_${m.startDate}`,
      title: "בדיקה תקופתית",
      detail:
        m.updateFrequency === "weekly"
          ? "תזכורת כללית לבדיקת המשכנתה (שבועי)."
          : m.updateFrequency === "quarterly"
          ? "תזכורת כללית לבדיקת המשכנתה (רבעוני)."
          : "תזכורת כללית לבדיקת המשכנתה (חודשי).",
      kind: "info",
    });
  }

  // reset dates soon/overdue
  const WINDOW_SOON = 30;
  const variableParts = (m.parts || []).filter((p) => p.rateType === "variable");

  for (const p of variableParts) {
    const isPrime = (p.label || "").trim() === "פריים";
    if (isPrime) continue;

    const d = parseDateSafe(p.nextResetDate);
    if (!d) continue;

    const dd = normalizeDate(d);
    const daysTo = daysBetween(today, dd);

    if (daysTo < 0) {
      out.push({
        id: `reset_overdue_${p.id}_${p.nextResetDate}`,
        title: "תחנה עברה",
        detail: `במסלול "${p.label}" תאריך התחנה היה ב־${dd.toLocaleDateString("he-IL")}. כדאי לוודא נתונים ולעדכן "תחנה הבאה".`,
        kind: "warning",
      });
    } else if (daysTo <= WINDOW_SOON) {
      out.push({
        id: `reset_soon_${p.id}_${p.nextResetDate}`,
        title: "תחנה מתקרבת",
        detail: `במסלול "${p.label}" תאריך התחנה ב־${dd.toLocaleDateString("he-IL")} (בעוד ${daysTo} ימים).`,
        kind: "attention",
      });
    }
  }

  const missingReset = variableParts.some((p) => {
    const isPrime = (p.label || "").trim() === "פריים";
    if (isPrime) return false;
    return !p.nextResetDate || !parseDateSafe(p.nextResetDate);
  });

  if (missingReset) {
    out.push({
      id: "data_missing_reset_for_variable",
      title: "חסר תאריך תחנה במסלול משתנה",
      detail: 'נמצא לפחות מסלול משתנה (שאינו פריים) ללא "תאריך תחנה הבא". בלי זה, התרעות סביב תחנות לא יהיו מדויקות.',
      kind: "info",
    });
  }

  return out;
}

function badgeColor(kind: UiAlert["kind"]) {
  if (kind === "warning") return "red";
  if (kind === "attention") return "orange";
  return "blue";
}

function badgeLabel(kind: UiAlert["kind"]) {
  if (kind === "warning") return "אזהרה";
  if (kind === "attention") return "לתשומת לב";
  return "מידע";
}

export default function AlertsPage() {
  const [mortgage, setMortgage] = useState<MortgageDraft | null>(null);
  const [state, setState] = useState<Record<string, AlertState>>({});

  useEffect(() => {
    setMortgage(loadLastMortgage());
    setState(loadAlertState());

    function onStorage() {
      setMortgage(loadLastMortgage());
      setState(loadAlertState());
    }
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", onStorage);
    };
  }, []);

  const today = useMemo(() => normalizeDate(new Date()), []);

  const alerts = useMemo(() => {
    if (!mortgage) return [];
    return computeAlerts(mortgage);
  }, [mortgage]);

  const visible = useMemo(() => alerts.filter((a) => !isHiddenByState(a.id, state, today)), [alerts, state, today]);

  function dismiss(id: string) {
    const next = { ...state, [id]: { ...(state[id] ?? {}), dismissedAt: new Date().toISOString() } };
    setState(next);
    saveAlertState(next);
  }

  function snooze7d(id: string) {
    const until = new Date();
    until.setDate(until.getDate() + 7);
    const next = { ...state, [id]: { ...(state[id] ?? {}), snoozedUntil: until.toISOString() } };
    setState(next);
    saveAlertState(next);
  }

  function resetAll() {
    const ok = window.confirm("לאפס מצב התרעות (מחיקת דחיות/הסתרות)?");
    if (!ok) return;
    const next: Record<string, AlertState> = {};
    setState(next);
    saveAlertState(next);
  }

  return (
    <Stack gap="lg">
      <PageHeader
        title="התרעות"
        subtitle="תזכורות סביב תחנות ותדירות בדיקה — כדי לדעת מתי לעצור ולעדכן."
        rightBadge={<Badge variant="light">{visible.length} פעילות</Badge>}
      />

      {!mortgage ? (
        <Alert color="gray" title="אין משכנתה שמורה">
          כדי להציג התרעות צריך ליצור/לשמור משכנתה.
        </Alert>
      ) : null}

      <SectionCard
        title="רשימת התרעות"
        subtitle="ניתן להסתיר (Dismiss) או לדחות ל־7 ימים. הכל מקומי בדפדפן."
        right={
          <Button size="xs" variant="light" onClick={resetAll}>
            איפוס מצב התרעות
          </Button>
        }
      >
        {!mortgage ? null : visible.length ? (
          <Stack gap="sm">
            {visible.map((a) => (
              <Card key={a.id} withBorder radius="lg" p="md">
                <Group justify="space-between" align="flex-start">
                  <div>
                    <Text fw={900}>{a.title}</Text>
                    <Text c="dimmed" size="sm" mt={4}>
                      {a.detail}
                    </Text>
                  </div>

                  <Badge variant="light" color={badgeColor(a.kind)}>
                    {badgeLabel(a.kind)}
                  </Badge>
                </Group>

                <Divider my="sm" />

                <Group justify="flex-end">
                  <Button size="xs" variant="default" onClick={() => snooze7d(a.id)}>
                    דחה 7 ימים
                  </Button>
                  <Button size="xs" color="red" variant="light" onClick={() => dismiss(a.id)}>
                    הסתר
                  </Button>
                </Group>
              </Card>
            ))}
          </Stack>
        ) : (
          <Alert color="gray" title="אין התרעות פעילות">
            כרגע אין התרעות להצגה (או שהן הוסתרו/נדחו).
          </Alert>
        )}
      </SectionCard>

      <SoftDisclaimer />
    </Stack>
  );
}
