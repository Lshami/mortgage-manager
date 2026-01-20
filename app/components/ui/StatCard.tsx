"use client";

import { Card, Stack, Text, Title } from "@mantine/core";

export default function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
}) {
  return (
    <Card withBorder radius="xl" p="md" style={{ height: "100%" }}>
      <Stack gap={6}>
        <Text c="dimmed" size="sm">
          {label}
        </Text>
        <Title order={3}>{value}</Title>
        {hint ? (
          <Text c="dimmed" size="xs">
            {hint}
          </Text>
        ) : null}
      </Stack>
    </Card>
  );
}
