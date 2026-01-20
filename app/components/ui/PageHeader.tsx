"use client";

import { Badge, Group, Stack, Text, Title } from "@mantine/core";

export default function PageHeader({
  title,
  subtitle,
  rightBadge,
}: {
  title: string;
  subtitle?: string;
  rightBadge?: React.ReactNode;
}) {
  return (
    <Group justify="space-between" align="flex-start" mb="sm">
      <Stack gap={4}>
        <Title order={1} style={{ lineHeight: 1.1 }}>
          {title}
        </Title>
        {subtitle ? (
          <Text c="dimmed" size="md">
            {subtitle}
          </Text>
        ) : null}
      </Stack>

      {rightBadge ?? <Badge variant="light">גרסה מוקדמת</Badge>}
    </Group>
  );
}
