"use client";

import { Alert, Text } from "@mantine/core";

export default function SoftDisclaimer({
  text,
}: {
  text?: string;
}) {
  return (
    <Alert color="gray" radius="lg" title="הבהרה">
      <Text c="dimmed" size="sm">
        {text ??
          "המידע והחישובים באפליקציה נועדו לסייע בניהול ומעקב. אינם מהווים המלצה לפעולה ואינם מחליפים ייעוץ מקצועי."}
      </Text>
    </Alert>
  );
}
