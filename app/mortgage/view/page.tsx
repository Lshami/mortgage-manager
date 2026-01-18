"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Card,
  Group,
  Stack,
  Title,
  Text,
  Button,
  Divider,
  Table,
  Badge,
} from "@mantine/core";
import {
  loadLastMortgage,
  clearLastMortgage,
  type MortgageDraft,
} from "@/lib/storage";

function freqLabel(freq: MortgageDraft["updateFrequency"]) {
  if (freq === "weekly") return "שבועי";
  if (freq === "monthly") return "חודשי";
  return "רבעוני";
}

function rateTypeLabel(t: "fixed" | "variable") {
  return t === "fixed" ? "קבועה" : "משתנה";
}

export default function MortgageViewPage() {
  const [m, setM] = useState<MortgageDraft | null>(null);

  useEffect(() => {
    setM(loadLastMortgage());
  }, []);

  const totalPartsBalance = useMemo(
    () => (m?.parts ?? []).reduce((s, p) => s + (Number(p.balance) || 0), 0),
    [m]
  );

  if (!m) {
    return (
      <Stack gap="md">
        <Title order={1}>אין משכנתה שמורה</Title>
        <Text c="dimmed">צור משכנתה כדי לראות אותה כאן.</Text>
        <Button component="a" href="/mortgage/new">
          יצירת משכנתה
        </Button>
      </Stack>
    );
  }

  return (
    <Stack gap="md">
      <Group justify="space-between" align="flex-start">
        <div>
          <Title order={1}>{m.name}</Title>
          <Text c="dimmed">
            נשמר מקומית בדפדפן · {new Date(m.createdAt).toLocaleString()}
          </Text>
          <Badge variant="light" mt="xs">
            תקופת עדכון: {freqLabel(m.updateFrequency)}
          </Badge>
        </div>

        <Group>
          <Button variant="light" component="a" href="/mortgage/new">
            עריכה
          </Button>
          <Button
            variant="subtle"
            color="red"
            onClick={() => {
              clearLastMortgage();
              setM(null);
            }}
          >
            מחיקה
          </Button>
        </Group>
      </Group>

      <Card withBorder radius="lg" p="lg">
        <Stack gap="xs">
          <Group justify="space-between">
            <Text c="dimmed">סוג נכס</Text>
            <Text fw={600}>{m.propertyType}</Text>
          </Group>

          <Group justify="space-between">
            <Text c="dimmed">סכום מקורי</Text>
            <Text fw={600}>₪{m.amount.toLocaleString()}</Text>
          </Group>

          <Group justify="space-between">
            <Text c="dimmed">תקופה</Text>
            <Text fw={600}>{m.years} שנים</Text>
          </Group>

          <Group justify="space-between">
            <Text c="dimmed">תאריך התחלה</Text>
            <Text fw={600}>{m.startDate}</Text>
          </Group>

          <Divider my="sm" />

          <Group justify="space-between">
            <Button variant="default" component="a" href="/">
              חזרה לבית
            </Button>
            <Button component="a" href="/mortgage/summary">
              חזרה לסיכום
            </Button>
          </Group>
        </Stack>
      </Card>

      <Card withBorder radius="lg" p="lg">
        <Title order={3}>תמהיל (מסלולים)</Title>
        <Text c="dimmed" size="sm">
          סה״כ יתרות במסלולים: ₪{totalPartsBalance.toLocaleString()}
        </Text>

        <Divider my="md" />

        {m.parts.length === 0 ? (
          <Text c="dimmed">לא הוזנו מסלולים.</Text>
        ) : (
          <Table striped highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>מסלול</Table.Th>
                <Table.Th>יתרה</Table.Th>
                <Table.Th>ריבית (%)</Table.Th>
                <Table.Th>סוג</Table.Th>
                <Table.Th>תחנה הבאה</Table.Th>
                <Table.Th>שנים שנותרו</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {m.parts.map((p) => (
                <Table.Tr key={p.id}>
                  <Table.Td>{p.label || "—"}</Table.Td>
                  <Table.Td>₪{Number(p.balance || 0).toLocaleString()}</Table.Td>
                  <Table.Td>{Number(p.ratePercent || 0).toString()}</Table.Td>
                  <Table.Td>{rateTypeLabel(p.rateType)}</Table.Td>
                  <Table.Td>{p.nextResetDate || "—"}</Table.Td>
                  <Table.Td>
                    {typeof p.yearsRemaining === "number" ? p.yearsRemaining : "—"}
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        )}
      </Card>
    </Stack>
  );
}
