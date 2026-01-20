"use client";

import { Badge, Card, Group, Stack, Text, Title } from "@mantine/core";

export default function SectionCard({
  title,
  subtitle,
  right,
  children,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Card withBorder radius="xl" p="lg">
      <Group justify="space-between" align="flex-start" mb="sm">
        <Stack gap={4}>
          <Title order={3}>{title}</Title>
          {subtitle ? (
            <Text c="dimmed" size="sm">
              {subtitle}
            </Text>
          ) : null}
        </Stack>
        {right ?? <Badge variant="light">מידע</Badge>}
      </Group>

      {children}
    </Card>
  );
}
