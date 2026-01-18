"use client";

import {
  Title,
  Text,
  Card,
  Stack,
  Group,
  TextInput,
  NumberInput,
  Select,
  Button,
  Divider,
  Badge,
  Alert,
  Radio,
} from "@mantine/core";
import { useSearchParams, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  saveLastMortgage,
  type MortgageDraft,
  type MortgagePart,
} from "@/lib/storage";

function freqLabel(freq: string | null) {
  if (freq === "weekly") return "שבועי";
  if (freq === "monthly") return "חודשי";
  if (freq === "quarterly") return "רבעוני";
  return "לא נבחר";
}

function isFreq(freq: string | null): freq is MortgageDraft["updateFrequency"] {
  return freq === "weekly" || freq === "monthly" || freq === "quarterly";
}

function uid(prefix = "p") {
  const c = globalThis.crypto as any;
  if (c && typeof c.randomUUID === "function") return `${prefix}_${c.randomUUID()}`;
  return `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function toNum(v: number | "", fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

type TrackKey =
  | "PRIME"
  | "FIXED_UNLINKED"
  | "FIXED_LINKED"
  | "VARIABLE_5_UNLINKED"
  | "VARIABLE_5_LINKED"
  | "VARIABLE_OTHER"
  | "OTHER";

/**
 * לוגיקה מקצועית (MVP):
 * - פריים: משתנה, אין תחנה בתאריך קבוע
 * - קבועה: קבועה, אין תחנה
 * - משתנה כל 5 / משתנה: משתנה, יש תחנה (אם ידוע)
 * - אחר: המשתמש בוחר (קבועה/משתנה) ואם משתנה — תאריך תחנה רלוונטי
 */
type TrackRule = {
  label: string;
  rateType: "fixed" | "variable" | "user";
  hasResetDate: "no" | "yes" | "ifVariable";
  help?: string;
};

const TRACK_RULES: Record<TrackKey, TrackRule> = {
  PRIME: {
    label: "פריים",
    rateType: "variable",
    hasResetDate: "no",
    help:
      'במסלול פריים הריבית משתנה לפי שינויים בריבית בנק ישראל, ולכן אין "תאריך תחנה" קבוע מראש.',
  },
  FIXED_UNLINKED: {
    label: "קבועה לא צמודה",
    rateType: "fixed",
    hasResetDate: "no",
  },
  FIXED_LINKED: {
    label: "קבועה צמודה למדד",
    rateType: "fixed",
    hasResetDate: "no",
  },
  VARIABLE_5_UNLINKED: {
    label: "משתנה כל 5 לא צמודה",
    rateType: "variable",
    hasResetDate: "yes",
  },
  VARIABLE_5_LINKED: {
    label: "משתנה כל 5 צמודה למדד",
    rateType: "variable",
    hasResetDate: "yes",
  },
  VARIABLE_OTHER: {
    label: "משתנה (אחר)",
    rateType: "variable",
    hasResetDate: "yes",
  },
  OTHER: {
    label: "אחר (הזנה ידנית)",
    rateType: "user",
    hasResetDate: "ifVariable",
    help: "מיועד למי שמכיר את תנאי המסלול. אם המסלול משתנה – הזן תאריך תחנה אם ידוע.",
  },
};

const TRACK_OPTIONS = (Object.keys(TRACK_RULES) as TrackKey[]).map((k) => ({
  value: k,
  label: TRACK_RULES[k].label,
}));

function rateTypeLabel(t: "fixed" | "variable") {
  return t === "fixed" ? "קבועה" : "משתנה";
}

export default function NewMortgageDetailsPage() {
  const sp = useSearchParams();
  const router = useRouter();

  const freqParam = sp.get("freq");
  const updateFrequency: MortgageDraft["updateFrequency"] = isFreq(freqParam)
    ? freqParam
    : "monthly";

  const [name, setName] = useState("המשכנתה שלי");
  const [propertyType, setPropertyType] = useState<string | null>("דירה יחידה");
  const [amount, setAmount] = useState<number | "">(1000000);
  const [years, setYears] = useState<number | "">(25);
  const [startDate, setStartDate] = useState("2026-01-01");

  // trackKey נשמר רק במסך (לא ב-storage)
  const [parts, setParts] = useState<(MortgagePart & { trackKey?: TrackKey })[]>([
    {
      id: uid("part"),
      trackKey: "PRIME",
      label: TRACK_RULES.PRIME.label,
      balance: 300000,
      ratePercent: 6.0,
      rateType: "variable",
      nextResetDate: undefined,
      yearsRemaining: 20,
    },
  ]);

  const totalPartsBalance = useMemo(
    () => parts.reduce((s, p) => s + (Number(p.balance) || 0), 0),
    [parts]
  );

  const totalMortgageAmount = Number(amount || 0);

  // בדיקת התאמה קשיחה: לפי שקלים שלמים
  const totalPartsRounded = useMemo(() => Math.round(totalPartsBalance), [totalPartsBalance]);
  const totalMortgageRounded = useMemo(
    () => Math.round(totalMortgageAmount),
    [totalMortgageAmount]
  );

  const amountsMatchExactly = useMemo(() => {
    // אם לא הוזן סכום כולל תקין/חיובי – נחסום (כי אין למה להתאים)
    if (!Number.isFinite(totalMortgageRounded) || totalMortgageRounded <= 0) return false;
    // אם אין מסלולים/סכום מסלולים 0 – נחסום (כי לא יכול להתאים)
    if (!Number.isFinite(totalPartsRounded) || totalPartsRounded <= 0) return false;
    return totalPartsRounded === totalMortgageRounded;
  }, [totalPartsRounded, totalMortgageRounded]);

  const amountDeltaRounded = useMemo(
    () => totalPartsRounded - totalMortgageRounded,
    [totalPartsRounded, totalMortgageRounded]
  );

  const amountStatus = useMemo(() => {
    if (!Number.isFinite(totalMortgageRounded) || totalMortgageRounded <= 0) return "none";
    if (!Number.isFinite(totalPartsRounded) || totalPartsRounded <= 0) return "none";
    if (amountsMatchExactly) return "ok";
    return amountDeltaRounded > 0 ? "over" : "under";
  }, [totalMortgageRounded, totalPartsRounded, amountsMatchExactly, amountDeltaRounded]);

  function updatePart(
    id: string,
    patch: Partial<(MortgagePart & { trackKey?: TrackKey })>
  ) {
    setParts((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }

  function removePart(id: string) {
    setParts((prev) => prev.filter((p) => p.id !== id));
  }

  function applyTrackRuleToPart(partId: string, trackKey: TrackKey) {
    const rule = TRACK_RULES[trackKey];

    const nextRateType =
      rule.rateType === "user" ? undefined : (rule.rateType as "fixed" | "variable");

    updatePart(partId, {
      trackKey,
      label: trackKey === "OTHER" ? "" : rule.label,
      ...(nextRateType ? { rateType: nextRateType } : {}),
      ...(rule.hasResetDate === "no" ? { nextResetDate: undefined } : {}),
    });
  }

  function addPart() {
    setParts((prev) => {
      if (prev.length >= 10) return prev;

      const trackKey: TrackKey = "PRIME";
      const rule = TRACK_RULES[trackKey];

      return [
        ...prev,
        {
          id: uid("part"),
          trackKey,
          label: rule.label,
          balance: 0,
          ratePercent: 0,
          rateType: rule.rateType === "user" ? "fixed" : rule.rateType,
          nextResetDate: undefined,
          yearsRemaining: undefined,
        },
      ];
    });
  }

  const hasTooManyParts = parts.length >= 10;

  const canSubmit = amountsMatchExactly;

  return (
    <Stack gap="md">
      <Group justify="space-between" align="flex-start">
        <div>
          <Title order={1}>יצירת משכנתה</Title>
          <Text c="dimmed">שלב 2 מתוך 2: הזנת פרטי המשכנתה והתמהיל.</Text>
        </div>
        <Badge variant="light">תקופת עדכון: {freqLabel(freqParam)}</Badge>
      </Group>

      <Card withBorder radius="lg" p="lg">
        <Stack gap="sm">
          <TextInput
            label="שם"
            value={name}
            onChange={(e) => setName(e.currentTarget.value)}
          />

          <Select
            label="סוג נכס"
            value={propertyType}
            onChange={setPropertyType}
            data={["דירה יחידה", "דירה חליפית", "דירה להשקעה"]}
          />

          <NumberInput
            label="סכום משכנתה כולל (₪)"
            value={amount}
            onChange={setAmount}
            thousandSeparator=","
            min={0}
          />

          <Group grow>
            <NumberInput
              label="תקופה (שנים)"
              value={years}
              onChange={setYears}
              min={1}
              max={40}
            />
            <TextInput
              label="תאריך התחלה"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.currentTarget.value)}
            />
          </Group>

          <Divider my="xs" />

          {/* תיאום סכומים + חסימה מלאה */}
          {amountStatus !== "none" ? (
            <Alert
              color={amountStatus === "ok" ? "green" : "orange"}
              title={
                amountStatus === "ok"
                  ? "תיאום סכומים: תקין"
                  : "תיאום סכומים חובה לפני המשך"
              }
            >
              <Text size="sm">
                סכום משכנתה כולל: ₪{totalMortgageRounded.toLocaleString()} ·
                סה״כ יתרות במסלולים: ₪{totalPartsRounded.toLocaleString()}
                {amountStatus !== "ok" ? (
                  <>
                    <br />
                    <b>לא ניתן להמשיך לסיכום</b> עד שסכום המסלולים יהיה שווה בדיוק לסכום הכולל.
                    <br />
                    <b>פער:</b> ₪{Math.abs(amountDeltaRounded).toLocaleString()}{" "}
                    {amountDeltaRounded > 0 ? "(עודף במסלולים)" : "(חסר במסלולים)"}.
                  </>
                ) : null}
              </Text>
            </Alert>
          ) : (
            <Alert color="orange" title="תיאום סכומים חובה לפני המשך">
              <Text size="sm">
                כדי להמשיך, יש להזין סכום משכנתה כולל &gt; 0 ולהזין מסלולים כך שסכומם יהיה שווה בדיוק לסכום הכולל.
              </Text>
            </Alert>
          )}

          <Group justify="space-between" align="flex-start">
            <div>
              <Title order={4}>תמהיל (מסלולים)</Title>
              <Text c="dimmed" size="sm">
                אין חישובים ואין המלצות — רק הזנת התמהיל כדי לאפשר התרעות חכמות בהמשך.
              </Text>
              <Text c="dimmed" size="sm">
                סה״כ יתרות במסלולים: ₪{totalPartsRounded.toLocaleString()}
              </Text>
            </div>

            <Button variant="light" onClick={addPart} disabled={hasTooManyParts}>
              הוסף מסלול
            </Button>
          </Group>

          <Stack gap="sm">
            {parts.map((p, idx) => {
              const trackKey = (p.trackKey ?? "OTHER") as TrackKey;
              const rule = TRACK_RULES[trackKey];

              const effectiveRateType: "fixed" | "variable" =
                rule.rateType === "user" ? p.rateType : (rule.rateType as any);

              const showRateTypeChoice = rule.rateType === "user";
              const showResetDate =
                rule.hasResetDate === "yes" ||
                (rule.hasResetDate === "ifVariable" && effectiveRateType === "variable");

              return (
                <Card key={p.id} withBorder radius="lg" p="md">
                  <Group justify="space-between" align="center" mb="xs">
                    <Badge variant="light">מסלול #{idx + 1}</Badge>
                    <Button
                      variant="subtle"
                      color="red"
                      onClick={() => removePart(p.id)}
                      disabled={parts.length <= 1}
                    >
                      מחק
                    </Button>
                  </Group>

                  <Stack gap="sm">
                    <Select
                      label="סוג מסלול"
                      placeholder="בחר מסלול"
                      searchable
                      data={TRACK_OPTIONS}
                      value={trackKey}
                      onChange={(v) => {
                        const key = (v ?? "OTHER") as TrackKey;
                        applyTrackRuleToPart(p.id, key);
                      }}
                    />

                    {rule.help ? (
                      <Text c="dimmed" size="sm">
                        {rule.help}
                      </Text>
                    ) : null}

                    {trackKey === "OTHER" ? (
                      <TextInput
                        label="שם מסלול (אחר)"
                        placeholder='למשל: "משתנה כל 3 לא צמודה"'
                        value={p.label}
                        onChange={(e) => updatePart(p.id, { label: e.currentTarget.value })}
                      />
                    ) : null}

                    <Group grow>
                      <NumberInput
                        label="יתרה נוכחית (₪)"
                        value={p.balance}
                        onChange={(v) => updatePart(p.id, { balance: toNum(v as any) })}
                        thousandSeparator=","
                        min={0}
                      />

                      <NumberInput
                        label="ריבית נוכחית (%)"
                        value={p.ratePercent}
                        onChange={(v) => updatePart(p.id, { ratePercent: toNum(v as any) })}
                        min={0}
                        max={30}
                        step={0.1}
                        decimalScale={3}
                      />
                    </Group>

                    {showRateTypeChoice ? (
                      <Radio.Group
                        label="סוג ריבית"
                        value={p.rateType}
                        onChange={(v) =>
                          updatePart(p.id, { rateType: v as "fixed" | "variable" })
                        }
                      >
                        <Group mt="xs">
                          <Radio value="fixed" label="קבועה" />
                          <Radio value="variable" label="משתנה" />
                        </Group>
                      </Radio.Group>
                    ) : (
                      <Group justify="space-between">
                        <Text c="dimmed">סוג ריבית</Text>
                        <Text fw={600}>{rateTypeLabel(effectiveRateType)}</Text>
                      </Group>
                    )}

                    {showResetDate ? (
                      <TextInput
                        label="תאריך תחנה הבא"
                        type="date"
                        value={p.nextResetDate ?? ""}
                        description="מומלץ להזין אם ידוע (לצורך התרעות לפני תחנה)."
                        onChange={(e) =>
                          updatePart(p.id, { nextResetDate: e.currentTarget.value })
                        }
                      />
                    ) : null}

                    <NumberInput
                      label="שנים שנותרו (אופציונלי)"
                      value={p.yearsRemaining ?? ""}
                      onChange={(v) =>
                        updatePart(p.id, {
                          yearsRemaining: v === "" ? undefined : Number(v),
                        })
                      }
                      min={0}
                      max={40}
                    />
                  </Stack>
                </Card>
              );
            })}
          </Stack>

          {hasTooManyParts ? (
            <Text c="dimmed" size="sm">
              הגעת למקסימום של 10 מסלולים ב-MVP.
            </Text>
          ) : null}

          <Divider my="xs" />

          <Group justify="space-between" align="flex-start">
            <Button variant="default" component="a" href="/mortgage/new">
              חזרה
            </Button>

            <Stack gap={6} align="flex-end">
              <Button
                disabled={!canSubmit}
                onClick={() => {
                  // עוד שכבת הגנה – לא אמור לקרות כי הכפתור disabled
                  if (!canSubmit) return;

                  const cleanedParts: MortgagePart[] = parts
                    .map((p) => {
                      const trackKey = (p.trackKey ?? "OTHER") as TrackKey;
                      const rule = TRACK_RULES[trackKey];

                      const effectiveRateType: "fixed" | "variable" =
                        rule.rateType === "user" ? p.rateType : (rule.rateType as any);

                      const allowReset =
                        rule.hasResetDate === "yes" ||
                        (rule.hasResetDate === "ifVariable" &&
                          effectiveRateType === "variable");

                      return {
                        id: p.id,
                        label: (p.label || "").trim(),
                        balance: Number(p.balance) || 0,
                        ratePercent: Number(p.ratePercent) || 0,
                        rateType: effectiveRateType,
                        nextResetDate: allowReset
                          ? (p.nextResetDate || "").trim() || undefined
                          : undefined,
                        yearsRemaining:
                          typeof p.yearsRemaining === "number" &&
                          Number.isFinite(p.yearsRemaining)
                            ? p.yearsRemaining
                            : undefined,
                      };
                    })
                    .filter(
                      (p) => p.label.length > 0 || p.balance > 0 || p.ratePercent > 0
                    );

                  const draft: MortgageDraft = {
                    id: uid("mortgage"),
                    createdAt: new Date().toISOString(),
                    updateFrequency,
                    name: name.trim() || "המשכנתה שלי",
                    propertyType: propertyType ?? "",
                    amount: Number(amount || 0),
                    years: Number(years || 0),
                    startDate,
                    parts: cleanedParts.length ? cleanedParts : [],
                  };

                  saveLastMortgage(draft);

                  const url =
                    `/mortgage/summary?` +
                    `freq=${encodeURIComponent(draft.updateFrequency)}` +
                    `&name=${encodeURIComponent(draft.name)}` +
                    `&propertyType=${encodeURIComponent(draft.propertyType)}` +
                    `&amount=${encodeURIComponent(String(draft.amount))}` +
                    `&years=${encodeURIComponent(String(draft.years))}` +
                    `&startDate=${encodeURIComponent(draft.startDate)}`;

                  router.push(url);
                }}
              >
                לסיכום
              </Button>

              {!canSubmit ? (
                <Text c="dimmed" size="sm">
                  כדי להמשיך לסיכום, סכום המסלולים חייב להיות שווה בדיוק לסכום המשכנתה הכולל.
                </Text>
              ) : null}
            </Stack>
          </Group>
        </Stack>
      </Card>
    </Stack>
  );
}
