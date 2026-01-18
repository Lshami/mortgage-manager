"use client";

import { useEffect, useMemo, useState } from "react";
import {
  MantineProvider,
  AppShell,
  Group,
  Anchor,
  Container,
  Text,
  Badge,
  Box,
  Divider,
  rem,
} from "@mantine/core";
import { Notifications } from "@mantine/notifications";
import "@mantine/core/styles.css";
import "@mantine/notifications/styles.css";
import { usePathname } from "next/navigation";
import { loadLastMortgage, type MortgageDraft } from "@/lib/storage";

const ALERT_STATE_KEY = "mm_alert_state_v1";

type AlertState = {
  dismissedAt?: string;
  snoozedUntil?: string;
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

function computeAlertIds(m: MortgageDraft): string[] {
  const today = normalizeDate(new Date());
  const ids: string[] = [];

  // תזכורת תקופתית (או בעיית תאריך התחלה)
  const sd = parseDateSafe(m.startDate);
  if (!sd) ids.push("data_startDate_invalid");
  else ids.push(`reminder_periodic_${m.updateFrequency}_${m.startDate}`);

  // תחנות שינוי למסלולים משתנים עם nextResetDate
  const WINDOW_SOON = 30;
  const variableParts = m.parts.filter((p) => p.rateType === "variable");

  for (const p of variableParts) {
    const d = parseDateSafe(p.nextResetDate);
    if (!d) continue;

    const dd = normalizeDate(d);
    const daysTo = daysBetween(today, dd);

    if (daysTo < 0) ids.push(`reset_overdue_${p.id}_${p.nextResetDate}`);
    else if (daysTo <= WINDOW_SOON) ids.push(`reset_soon_${p.id}_${p.nextResetDate}`);
  }

  // איכות נתונים: משתנים בלי תאריך תחנה
  const missingReset = variableParts.some(
    (p) => !p.nextResetDate || !parseDateSafe(p.nextResetDate)
  );
  if (missingReset) ids.push("data_missing_reset_for_variable");

  return ids;
}

function isActivePath(currentPath: string, href: string) {
  if (href === "/") return currentPath === "/";
  return currentPath === href || currentPath.startsWith(href + "/");
}

function NavPill({
  href,
  label,
  active,
  rightBadge,
}: {
  href: string;
  label: string;
  active: boolean;
  rightBadge?: React.ReactNode;
}) {
  const bg = active ? "var(--mantine-color-indigo-1)" : "var(--mantine-color-gray-0)";
  const border = active ? "var(--mantine-color-indigo-3)" : "var(--mantine-color-gray-2)";

  return (
    <Anchor
      href={href}
      underline="never"
      fw={800}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: rem(8),
        padding: `${rem(8)} ${rem(12)}`,
        borderRadius: rem(999),
        background: bg,
        border: `1px solid ${border}`,
        transition: "transform 120ms ease, background 120ms ease, border 120ms ease",
      }}
    >
      <span>{label}</span>
      {rightBadge}
    </Anchor>
  );
}

export default function Providers({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [badgeCount, setBadgeCount] = useState<number>(0);

  useEffect(() => {
    function recalc() {
      const m = loadLastMortgage();
      if (!m) {
        setBadgeCount(0);
        return;
      }

      const ids = computeAlertIds(m);
      const state = loadAlertState();
      const today = normalizeDate(new Date());
      const visible = ids.filter((id) => !isHiddenByState(id, state, today));
      setBadgeCount(visible.length);
    }

    recalc();
    window.addEventListener("focus", recalc);
    window.addEventListener("storage", recalc);

    return () => {
      window.removeEventListener("focus", recalc);
      window.removeEventListener("storage", recalc);
    };
  }, []);

  const alertsBadge =
    badgeCount > 0 ? (
      <Badge size="sm" variant="filled">
        {badgeCount}
      </Badge>
    ) : undefined;

  const links = useMemo(
    () => [
      { href: "/", label: "בית" },
      { href: "/mortgage/new", label: "יצירת משכנתה" },
      { href: "/mortgage/summary", label: "סיכום" },
      { href: "/alerts", label: "התרעות", rightBadge: alertsBadge },
      { href: "/settings", label: "הגדרות" },
    ],
    [alertsBadge]
  );

  return (
    <MantineProvider
      theme={{
        primaryColor: "indigo",
        defaultRadius: "md",
        fontFamily:
          'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", "Liberation Sans", sans-serif',
        headings: { fontFamily: "inherit" },
      }}
    >
      <Notifications position="top-right" />

      <AppShell header={{ height: 72 }} padding="md">
        <AppShell.Header>
          <Box
            h="100%"
            style={{
              borderBottom: "1px solid var(--mantine-color-gray-2)",
              background:
                "linear-gradient(180deg, var(--mantine-color-gray-0), var(--mantine-color-gray-1))",
            }}
          >
            <Container size="lg" h="100%">
              <Group h="100%" justify="space-between" align="center">
                <Group gap="sm">
                  {links.map((l) => (
                    <NavPill
                      key={l.href}
                      href={l.href}
                      label={l.label}
                      active={isActivePath(pathname || "/", l.href)}
                      rightBadge={l.rightBadge}
                    />
                  ))}
                </Group>

                <Group gap="xs">
                  <Text fw={900} size="lg">
                    Mortgage Manager
                  </Text>
                  <Badge variant="light">MVP</Badge>
                </Group>
              </Group>
            </Container>
          </Box>
        </AppShell.Header>

        <AppShell.Main>
          <Container size="lg">{children}</Container>

          <Divider my="xl" />
          <Container size="lg">
            <Group justify="space-between" align="center">
              <Text c="dimmed" size="sm">
                © Mortgage Manager · MVP
              </Text>

              <Group gap="md">
                <Anchor href="/settings" size="sm">
                  הגדרות
                </Anchor>
                <Anchor href="/about" size="sm">
                  אודות · אחריות · נגישות
                </Anchor>
              </Group>
            </Group>
          </Container>
        </AppShell.Main>
      </AppShell>
    </MantineProvider>
  );
}
