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
} from "@mantine/core";
import { useState } from "react";

export default function NewMortgagePage() {
  const [name, setName] = useState("המשכנתה שלי");
  const [propertyType, setPropertyType] = useState<string | null>("דירה יחידה");
  const [amount, setAmount] = useState<number | "">(1000000);
  const [years, setYears] = useState<number | "">(25);
  const [startDate, setStartDate] = useState("2026-01-01");

  return (
    <Stack gap="md">
      <div>
        <Title order={1}>יצירת משכנתה</Title>
        <Text c="dimmed">
          בשלב הזה זה טופס UI בלבד. בהמשך נוסיף שמירה וניהול מסלולים.
        </Text>
      </div>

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
            label="סכום משכנתה מקורי (₪)"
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

          <Group justify="space-between">
            <Button variant="default" component="a" href="/">
              חזרה
            </Button>
            <Button
              onClick={() => {
                alert(
                  `נוצר (UI בלבד):\n${name}\n${propertyType}\n₪${amount}\n${years} שנים\nהתחלה: ${startDate}`
                );
              }}
            >
              המשך
            </Button>
          </Group>
        </Stack>
      </Card>
    </Stack>
  );
}
