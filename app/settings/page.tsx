"use client";

import { useState } from "react";
import { Alert, Badge, Button, Card, Group, Stack, Text, Title } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import PageHeader from "../components/ui/PageHeader";
import SectionCard from "../components/ui/SectionCard";
import SoftDisclaimer from "../components/ui/SoftDisclaimer";
import { clearLastMortgage, loadLastMortgage } from "@/lib/storage";
import { clearMarketSnapshot, loadMarketSnapshot } from "@/lib/marketStorage";

export default function SettingsPage() {
  const [msg, setMsg] = useState<string | null>(null);

  function handleClearMortgage() {
    const ok = window.confirm("למחוק את המשכנתה השמורה מהדפדפן?");
    if (!ok) return;

    clearLastMortgage();
    notifications.show({
      title: "נמחק",
      message: "המשכנתה השמורה נמחקה מהדפדפן.",
      color: "green",
      autoClose: 3500,
    });
    setMsg("המשכנתה השמורה נמחקה.");
  }

  function handleClearMarket() {
    const ok = window.confirm("לאפס נתוני שוק (Snapshot) שנשמרו לאינדיקציות?");
    if (!ok) return;

    clearMarketSnapshot();
    notifications.show({
      title: "אופס",
      message: "נתוני השוק אופסו.",
      color: "blue",
      autoClose: 3500,
    });
    setMsg("נתוני השוק אופסו.");
  }

  function handleStatus() {
    const m = loadLastMortgage();
    const s = loadMarketSnapshot();

    const hasMortgage = !!m;
    const hasMarket = !!s;

    setMsg(
      `סטטוס מקומי: משכנתה שמורה: ${hasMortgage ? "כן" : "לא"} · נתוני שוק: ${hasMarket ? "כן" : "לא"}`
    );
  }

  return (
    <Stack gap="lg">
      <PageHeader
        title="הגדרות"
        subtitle="ניהול נתונים מקומיים בדפדפן (איפוס/בדיקה)."
        rightBadge={<Badge variant="light">Settings</Badge>}
      />

      {msg ? (
        <Alert color="gray" title="מידע">
          {msg}
        </Alert>
      ) : null}

      <SectionCard title="סטטוס מקומי" subtitle="בדיקה מה שמור בדפדפן כרגע." right={<Badge variant="light">Local</Badge>}>
        <Group>
          <Button variant="light" onClick={handleStatus}>
            בדיקת סטטוס
          </Button>
        </Group>

        <Text c="dimmed" size="sm" mt="sm">
          הנתונים נשמרים בדפדפן בלבד. אם תמחוק נתוני אתר/דפדפן — גם הנתונים ימחקו.
        </Text>
      </SectionCard>

      <SectionCard title="איפוס נתונים" subtitle="פעולות בלתי הפיכות (מוחקות נתונים מקומיים)." right={<Badge variant="light">זהירות</Badge>}>
        <Group>
          <Button color="red" variant="default" onClick={handleClearMortgage}>
            מחיקת משכנתה שמורה
          </Button>

          <Button color="red" variant="light" onClick={handleClearMarket}>
            איפוס נתוני שוק
          </Button>
        </Group>
      </SectionCard>

      <Card withBorder radius="xl" p="lg">
        <Title order={4}>ניסוח אחר במקום “ללא ייעוץ”</Title>
        <Text c="dimmed" size="sm">
          אנחנו משתמשים בניסוח עדין וקבוע:{" "}
          <b>“כלי ניהול ומעקב — אינו מחליף ייעוץ מקצועי”</b>.
        </Text>
      </Card>

      <SoftDisclaimer />
    </Stack>
  );
}
