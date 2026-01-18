"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Divider,
  Group,
  Select,
  Stack,
  Text,
  TextInput,
  Title,
  SimpleGrid,
  Box,
  ThemeIcon,
  Progress,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useRouter, useSearchParams } from "next/navigation";
import {
  loadLastMortgage,
  saveMortgageDraft,
  type MortgageDraft,
  type MortgagePartDraft,
} from "@/lib/storage";
import { IconCalendar, IconCash, IconPercentage, IconTrash } from "@tabler/icons-react";

function nowIso() {
  return new Date().toISOString();
}

function formatRelativeSaved(iso: string | null) {
  if (!iso) return "—";
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "—";
  const diffSec = Math.max(0, Math.floor((Date.now() - t) / 1000));
  if (diffSec < 5) return "כרגע";
  if (diffSec < 60) return `לפני ${diffSec} שניות`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `לפני ${diffMin} דקות`;
  const diffHr = Math.floor(diffMin / 60);
  return `לפני ${diffHr} שעות`;
}

function toNumberSafe(v: string) {
  const cleaned = v.replace(/,/g, "").trim();
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : NaN;
}

function money(n: number) {
  return `₪${Math.round(n).toLocaleString()}`;
}

type RateType = "fixed" | "variable";

const TRACK_OPTIONS = [
  { value: "prime", label: "פריים" },
  { value: "fixed_unlinked", label: "קבועה לא צמודה" },
  { value: "fixed_linked", label: "קבועה צמודה" },
  { value: "var5_unlinked", label: "משתנה כל 5 לא צמודה" },
  { value: "var5_linked", label: "משתנה כל 5 צמודה" },
  { value: "var3_unlinked", label: "משתנה כל 3 לא צמודה" },
  { value: "var3_linked", label: "משתנה כל 3 צמודה" },
];

function trackToDefaults(track: string): { label: string; rateType: RateType; needsResetDate: boolean } {
  switch (track) {
    case "prime":
      return { label: "פריים", rateType: "variable", needsResetDate: false };
    case "fixed_unlinked":
      return { label: "קבועה לא צמודה", rateType: "fixed", needsResetDate: false };
    case "fixed_linked":
      return { label: "קבועה צמודה", rateType: "fixed", needsResetDate: false };
    case "var5_unlinked":
      return { label: "משתנה כל 5 לא צמודה", rateType: "variable", needsResetDate: true };
    case "var5_linked":
      return { label: "משתנה כל 5 צמודה", rateType: "variable", needsResetDate: true };
    case "var3_unlinked":
      return { label: "משתנה כל 3 לא צמודה", rateType: "variable", needsResetDate: true };
    case "var3_linked":
      return { label: "משתנה כל 3 צמודה", rateType: "variable", needsResetDate: true };
    default:
      return { label: "מסלול", rateType: "fixed", needsResetDate: false };
  }
}

function PartCard({
  p,
  totalMortgageAmount,
  onRemove,
}: {
  p: MortgagePartDraft;
  totalMortgageAmount: number;
  onRemove: () => void;
}) {
  const share =
    totalMortgageAmount > 0 ? Math.min(100, Math.max(0, (p.balance / totalMortgageAmount) * 100)) : 0;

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

        <Button variant="subtle" color="red" onClick={onRemove} leftSection={<IconTrash size={16} />}>
          מחק
        </Button>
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
              <IconPercentage size={16} />
            </ThemeIcon>
            <Text size="sm" c="dimmed">
              ריבית
            </Text>
          </Group>
          <Text fw={700}>{p.ratePercent}%</Text>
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

        <Box mt={6}>
          <Text size="xs" c="dimmed" mb={6}>
            חלק יחסי מהמשכנתה
          </Text>
          <Progress value={share} />
        </Box>

        <Text size="xs" c="dimmed">
          שנים שנותרו: <b>{p.yearsRemaining}</b>
        </Text>
      </Stack>
    </Card>
  );
}

export default function MortgageNewPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // anchor לתמהיל
  const partsRef = useRef<HTMLDivElement | null>(null);

  // פרטים כלליים
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [years, setYears] = useState("");
  const [startDate, setStartDate] = useState("");
  const [updateFrequency, setUpdateFrequency] = useState<"weekly" | "monthly" | "quarterly">(
    "monthly"
  );

  // תמהיל
  const [parts, setParts] = useState<MortgagePartDraft[]>([]);

  // UI
  const [error, setError] = useState<string | null>(null);
  const [lastAutoSavedAt, setLastAutoSavedAt] = useState<string | null>(null);
  const [autoSaveEnabled, setAutoSaveEnabled] = useState(true);

  // internal
  const didHydrateRef = useRef(false);
  const autoSaveTimer = useRef<number | null>(null);
  const draftIdRef = useRef<string | null>(null);

  // טופס להוספת מסלול
  const [newTrack, setNewTrack] = useState<string | null>(null);
  const [newBalance, setNewBalance] = useState("");
  const [newRate, setNewRate] = useState("");
  const [newYearsRemaining, setNewYearsRemaining] = useState("");
  const [newResetDate, setNewResetDate] = useState("");

  // 1) טעינת טיוטה קיימת
  useEffect(() => {
    const existing = loadLastMortgage();
    if (existing) {
      draftIdRef.current = existing.id || crypto.randomUUID();
      setName(existing.name ?? "");
      setAmount(existing.amount ? String(existing.amount) : "");
      setYears(existing.years ? String(existing.years) : "");
      setStartDate(existing.startDate ?? "");
      setUpdateFrequency(existing.updateFrequency ?? "monthly");
      setParts(Array.isArray(existing.parts) ? existing.parts : []);
    } else {
      draftIdRef.current = crypto.randomUUID();
      setParts([]);
    }
    didHydrateRef.current = true;
  }, []);

  // 1.5) אם הגיעו מהתרעות עם focus=parts — לגלול לתמהיל
  useEffect(() => {
    const focus = searchParams?.get("focus");
    if (focus !== "parts") return;

    // לתת למסך להתרנדר קודם
    const t = window.setTimeout(() => {
      partsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 200);

    return () => window.clearTimeout(t);
  }, [searchParams]);

  const amountNum = useMemo(() => toNumberSafe(amount), [amount]);
  const yearsNum = useMemo(() => toNumberSafe(years), [years]);

  const totalPartsBalance = useMemo(() => {
    return parts.reduce((s, p) => s + (Number(p.balance) || 0), 0);
  }, [parts]);

  const partsMatchTotal = useMemo(() => {
    if (!Number.isFinite(amountNum) || amountNum <= 0) return false;
    return Math.round(totalPartsBalance) === Math.round(amountNum);
  }, [amountNum, totalPartsBalance]);

  const draft: MortgageDraft = useMemo(
    () => ({
      id: draftIdRef.current ?? crypto.randomUUID(),
      name: name ?? "",
      amount: Number.isFinite(amountNum) ? amountNum : 0,
      years: Number.isFinite(yearsNum) ? yearsNum : 0,
      startDate: startDate ? startDate : null,
      updateFrequency,
      parts,
    }),
    [name, amountNum, yearsNum, startDate, updateFrequency, parts]
  );

  // 2) שמירה אוטומטית (debounced)
  useEffect(() => {
    if (!autoSaveEnabled) return;
    if (!didHydrateRef.current) return;

    if (autoSaveTimer.current) {
      window.clearTimeout(autoSaveTimer.current);
      autoSaveTimer.current = null;
    }

    autoSaveTimer.current = window.setTimeout(() => {
      saveMortgageDraft(draft);
      setLastAutoSavedAt(nowIso());
    }, 600);

    return () => {
      if (autoSaveTimer.current) {
        window.clearTimeout(autoSaveTimer.current);
        autoSaveTimer.current = null;
      }
    };
  }, [draft, autoSaveEnabled]);

  function addPart() {
    setError(null);

    if (!newTrack) {
      setError("בחר מסלול מהרשימה.");
      return;
    }

    const defs = trackToDefaults(newTrack);

    const bal = toNumberSafe(newBalance);
    const rate = toNumberSafe(newRate);
    const yrsRem = toNumberSafe(newYearsRemaining);

    if (!Number.isFinite(bal) || bal <= 0) {
      setError("יתרה למסלול חייבת להיות מספר חיובי.");
      return;
    }
    if (!Number.isFinite(rate) || rate < 0) {
      setError("ריבית חייבת להיות מספר (אפשר 0).");
      return;
    }
    if (!Number.isFinite(yrsRem) || yrsRem <= 0) {
      setError("שנים שנותרו חייב להיות מספר חיובי.");
      return;
    }

    let reset: string | null = null;
    if (defs.needsResetDate) {
      if (!newResetDate) {
        setError("במסלול משתנה (למשל 'משתנה כל 5') צריך להזין 'תאריך תחנה הבא'.");
        return;
      }
      reset = newResetDate;
    } else {
      reset = null;
    }

    const p: MortgagePartDraft = {
      id: crypto.randomUUID(),
      label: defs.label,
      balance: bal,
      ratePercent: rate,
      rateType: defs.rateType,
      nextResetDate: reset,
      yearsRemaining: yrsRem,
    };

    setParts((prev) => [...prev, p]);

    setNewTrack(null);
    setNewBalance("");
    setNewRate("");
    setNewYearsRemaining("");
    setNewResetDate("");
  }

  function removePart(id: string) {
    setParts((prev) => prev.filter((p) => p.id !== id));
  }

  function handleSaveFinal() {
    setError(null);

    if (!name.trim() || !amount.trim() || !years.trim()) {
      setError("יש למלא שם משכנתה, סכום ותקופה.");
      return;
    }

    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      setError("סכום המשכנתה חייב להיות מספר חיובי.");
      return;
    }

    if (!Number.isFinite(yearsNum) || yearsNum <= 0) {
      setError("תקופה (שנים) חייבת להיות מספר חיובי.");
      return;
    }

    if (parts.length === 0) {
      setError("יש להזין לפחות מסלול אחד בתמהיל.");
      return;
    }
    if (!partsMatchTotal) {
      setError(
        `סך היתרות במסלולים (${money(totalPartsBalance)}) חייב להיות בדיוק סכום המשכנתה (${money(amountNum)}).`
      );
      return;
    }

    for (const p of parts) {
      const isPrime = p.label === "פריים";
      if (p.rateType === "variable" && !isPrime) {
        if (!p.nextResetDate) {
          setError(`במסלול "${p.label}" חובה להזין "תאריך תחנה הבא".`);
          return;
        }
      }
      if (p.rateType === "fixed") p.nextResetDate = null;
      if (isPrime) p.nextResetDate = null;
    }

    saveMortgageDraft({
      ...draft,
      id: draftIdRef.current ?? crypto.randomUUID(),
      name: name.trim(),
      amount: amountNum,
      years: yearsNum,
    });

    notifications.show({
      title: "המשכנתה נשמרה בהצלחה",
      message: "הנתונים נשמרו בדפדפן. אפשר לעבור לסיכום או להתרעות.",
      color: "green",
      autoClose: 6000,
      withCloseButton: true,
      action: {
        label: "מעבר לסיכום",
        onClick: () => router.push("/mortgage/summary"),
      },
    });
  }

  const autoSavedLabel = formatRelativeSaved(lastAutoSavedAt);

  return (
    <Stack gap="md">
      <Group justify="space-between" align="flex-start">
        <div>
          <Title order={1}>יצירת משכנתה</Title>
          <Text c="dimmed">
            פרטים כלליים + תמהיל מסלולים. שמירה אוטומטית מופעלת כברירת מחדל.
          </Text>
        </div>
        <Badge variant="light">MVP</Badge>
      </Group>

      {error && (
        <Alert color="red" title="שגיאה">
          {error}
        </Alert>
      )}

      {/* פרטים כלליים */}
      <Card withBorder radius="xl" p="lg">
        <Group justify="space-between" align="flex-start">
          <div>
            <Title order={3}>פרטים כלליים</Title>
            <Text c="dimmed" size="sm">
              הנתונים נשמרים מקומית בדפדפן.
            </Text>
          </div>
          <Badge variant="light">שלב 1</Badge>
        </Group>

        <Divider my="sm" />

        <Stack gap="sm">
          <TextInput
            label="שם המשכנתה"
            placeholder="לדוגמה: דירה ראשונה"
            value={name}
            onChange={(e) => setName(e.currentTarget.value)}
          />

          <Group grow>
            <TextInput
              label="סכום משכנתה (₪)"
              placeholder="לדוגמה: 1,200,000"
              value={amount}
              onChange={(e) => setAmount(e.currentTarget.value)}
            />
            <TextInput
              label="תקופה (שנים)"
              placeholder="לדוגמה: 25"
              value={years}
              onChange={(e) => setYears(e.currentTarget.value)}
            />
          </Group>

          <Group grow>
            <TextInput
              label="תאריך התחלה (אופציונלי)"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.currentTarget.value)}
            />

            <Select
              label="תדירות בדיקה כללית"
              value={updateFrequency}
              onChange={(v) => setUpdateFrequency((v as any) ?? "monthly")}
              data={[
                { value: "weekly", label: "שבועי" },
                { value: "monthly", label: "חודשי" },
                { value: "quarterly", label: "רבעוני" },
              ]}
            />
          </Group>

          <Divider my="sm" />

          <Group justify="space-between" align="center">
            <Button
              variant={autoSaveEnabled ? "light" : "default"}
              onClick={() => setAutoSaveEnabled((v) => !v)}
            >
              {autoSaveEnabled ? "כבה שמירה אוטומטית" : "הפעל שמירה אוטומטית"}
            </Button>

            <Text c="dimmed" size="sm">
              נשמר אוטומטית: <b>{autoSaveEnabled ? autoSavedLabel : "כבוי"}</b>
            </Text>
          </Group>
        </Stack>
      </Card>

      {/* תמהיל */}
      <div ref={partsRef} />
      <Card withBorder radius="xl" p="lg">
        <Group justify="space-between" align="flex-start">
          <div>
            <Title order={3}>תמהיל (מסלולים)</Title>
            <Text c="dimmed" size="sm">
              סך היתרות: <b>{money(totalPartsBalance)}</b> · סכום משכנתה:{" "}
              <b>{Number.isFinite(amountNum) ? money(amountNum) : "—"}</b>
            </Text>
          </div>

          <Badge color={partsMatchTotal ? "green" : "orange"} variant="light">
            {partsMatchTotal ? "תואם לסכום" : "לא תואם"}
          </Badge>
        </Group>

        <Divider my="sm" />

        <Card withBorder radius="xl" p="md" style={{ background: "var(--mantine-color-gray-0)" }}>
          <Group justify="space-between" align="flex-start">
            <div>
              <Title order={4}>הוספת מסלול</Title>
              <Text c="dimmed" size="sm">
                פריים/קבועה: בלי תאריך תחנה · משתנה (כל 3/5): עם תאריך תחנה
              </Text>
            </div>
            <Badge variant="light">שלב 2</Badge>
          </Group>

          <Divider my="sm" />

          <Stack gap="sm">
            <Select
              label="שם מסלול"
              placeholder="בחר מסלול מהרשימה"
              data={TRACK_OPTIONS}
              value={newTrack}
              onChange={setNewTrack}
              searchable
              nothingFoundMessage="לא נמצא"
            />

            <Group grow align="flex-end">
              <TextInput
                label="יתרה למסלול (₪)"
                placeholder="לדוגמה: 300000"
                value={newBalance}
                onChange={(e) => setNewBalance(e.currentTarget.value)}
              />
              <TextInput
                label="ריבית (%)"
                placeholder="לדוגמה: 6"
                value={newRate}
                onChange={(e) => setNewRate(e.currentTarget.value)}
              />
              <TextInput
                label="שנים שנותרו"
                placeholder="לדוגמה: 25"
                value={newYearsRemaining}
                onChange={(e) => setNewYearsRemaining(e.currentTarget.value)}
              />
            </Group>

            {newTrack && trackToDefaults(newTrack).needsResetDate ? (
              <TextInput
                label="תאריך תחנה הבא"
                type="date"
                value={newResetDate}
                onChange={(e) => setNewResetDate(e.currentTarget.value)}
              />
            ) : null}

            <Group justify="flex-end">
              <Button onClick={addPart}>הוסף מסלול</Button>
            </Group>
          </Stack>
        </Card>

        <Divider my="md" />

        {parts.length === 0 ? (
          <Text c="dimmed">עדיין לא הוזנו מסלולים.</Text>
        ) : (
          <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
            {parts.map((p) => (
              <PartCard
                key={p.id}
                p={p}
                totalMortgageAmount={Number.isFinite(amountNum) ? amountNum : 0}
                onRemove={() => removePart(p.id)}
              />
            ))}
          </SimpleGrid>
        )}

        <Divider my="md" />

        {!partsMatchTotal && Number.isFinite(amountNum) && amountNum > 0 ? (
          <Alert color="orange" title="חובה התאמה מלאה">
            כדי להמשיך, סך היתרות במסלולים חייב להיות <b>בדיוק</b> סכום המשכנתה.
          </Alert>
        ) : null}
      </Card>

      {/* פעולות */}
      <Card withBorder radius="xl" p="lg">
        <Group justify="space-between" align="center">
          <Button variant="default" component="a" href="/">
            חזרה לבית
          </Button>

          <Group gap="sm">
            <Button variant="default" component="a" href="/mortgage/summary">
              לסיכום
            </Button>
            <Button onClick={handleSaveFinal} disabled={!partsMatchTotal || parts.length === 0}>
              שמור משכנתה
            </Button>
          </Group>
        </Group>

        <Text c="dimmed" size="sm" mt="sm">
          המידע נשמר מקומית בדפדפן. אין חישובים, אין ייעוץ ואין שליחה לגורם חיצוני.
        </Text>
      </Card>
    </Stack>
  );
}
