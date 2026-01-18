"use client";

import { useRef, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Divider,
  Group,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import Link from "next/link";
import { clearLastMortgage, loadLastMortgage, saveMortgageDraft } from "@/lib/storage";

function downloadTextFile(filename: string, content: string, mime = "application/json") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function safeJsonParse(text: string): { ok: true; value: any } | { ok: false; error: string } {
  try {
    const v = JSON.parse(text);
    return { ok: true, value: v };
  } catch {
    return { ok: false, error: "הקובץ אינו JSON תקין." };
  }
}

function isDraftLike(v: any) {
  return (
    v &&
    typeof v === "object" &&
    typeof v.id === "string" &&
    typeof v.name === "string" &&
    typeof v.amount === "number" &&
    typeof v.years === "number" &&
    typeof v.updateFrequency === "string" &&
    Array.isArray(v.parts)
  );
}

export default function SettingsPage() {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);

  const hasDraft = !!loadLastMortgage();

  function handleExport() {
    const draft = loadLastMortgage();
    if (!draft) {
      notifications.show({
        title: "אין מה לייצא",
        message: "לא נמצאה משכנתה שמורה בדפדפן.",
        color: "gray",
      });
      return;
    }

    const ts = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    const filename = `mortgage-manager-backup-${ts}.json`;
    downloadTextFile(filename, JSON.stringify(draft, null, 2));

    notifications.show({
      title: "הורד גיבוי",
      message: "קובץ JSON ירד למחשב.",
      color: "green",
    });
  }

  function handleClickImport() {
    fileRef.current?.click();
  }

  async function handleImportFile(file: File) {
    setBusy(true);
    try {
      const text = await file.text();
      const parsed = safeJsonParse(text);
      if (!parsed.ok) {
        notifications.show({ title: "ייבוא נכשל", message: parsed.error, color: "red" });
        return;
      }

      if (!isDraftLike(parsed.value)) {
        notifications.show({
          title: "ייבוא נכשל",
          message:
            "מבנה הקובץ לא תואם את פורמט הגיבוי של האפליקציה. ודא שזה קובץ שיצאת מכאן.",
          color: "red",
          autoClose: 7000,
        });
        return;
      }

      // שמירה כטיוטה פעילה
      saveMortgageDraft(parsed.value);

      notifications.show({
        title: "ייבוא הצליח",
        message: "הנתונים נטענו. אפשר לעבור לסיכום.",
        color: "green",
        autoClose: 6000,
      });
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function handleReset() {
    const ok = window.confirm("למחוק את כל הנתונים המקומיים ולבצע התחלה מחדש?");
    if (!ok) return;

    clearLastMortgage();

    notifications.show({
      title: "אופס",
      message: "הנתונים המקומיים נמחקו. אפשר להתחיל מחדש.",
      color: "green",
    });
  }

  return (
    <Stack gap="md">
      <Group justify="space-between" align="flex-start">
        <div>
          <Title order={1}>הגדרות</Title>
          <Text c="dimmed">גיבוי/שחזור ואיפוס נתונים (מקומי בדפדפן).</Text>
        </div>
        <Badge variant="light">Settings</Badge>
      </Group>

      <Group>
        <Button component={Link} href="/mortgage/summary" variant="light">
          חזרה לסיכום
        </Button>
        <Button component={Link} href="/" variant="default">
          דף הבית
        </Button>
      </Group>

      <Card withBorder radius="xl" p="lg">
        <Title order={3}>גיבוי ושחזור</Title>
        <Text c="dimmed" size="sm">
          הגיבוי הוא קובץ JSON שנשמר אצלך בלבד. אין שליחה לשרת.
        </Text>

        <Divider my="sm" />

        <Group wrap="wrap">
          <Button onClick={handleExport} disabled={!hasDraft || busy}>
            הורד גיבוי (JSON)
          </Button>

          <Button variant="default" onClick={handleClickImport} disabled={busy}>
            טען מגיבוי (JSON)
          </Button>

          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            style={{ display: "none" }}
            onChange={(e) => {
              const f = e.currentTarget.files?.[0];
              if (!f) return;
              void handleImportFile(f);
            }}
          />
        </Group>

        <Alert mt="md" color="gray" title="טיפ">
          שמור גיבוי לפני שינויים גדולים בתמהיל.
        </Alert>
      </Card>

      <Card withBorder radius="xl" p="lg">
        <Title order={3}>איפוס נתונים</Title>
        <Text c="dimmed" size="sm">
          מוחק את כל הנתונים המקומיים של המשכנתה מהדפדפן הזה.
        </Text>

        <Divider my="sm" />

        <Button color="red" variant="default" onClick={handleReset} disabled={busy}>
          מחק הכל והתחל מחדש
        </Button>
      </Card>

      <Card withBorder radius="xl" p="lg">
        <Title order={4}>הבהרה / אחריות מוגבלת</Title>
        <Text c="dimmed" size="sm">
          מדובר בכלי לניהול מידע בלבד. אין כאן ייעוץ ואין התחייבות לתוצאה. השימוש באחריות המשתמש/ת.
        </Text>
      </Card>
    </Stack>
  );
}
