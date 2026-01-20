"use client";

import { Badge, Card, List, Stack, Text, Title } from "@mantine/core";
import PageHeader from "../components/ui/PageHeader";
import SectionCard from "../components/ui/SectionCard";
import SoftDisclaimer from "../components/ui/SoftDisclaimer";

export default function AccessibilityPage() {
  return (
    <Stack gap="lg">
      <PageHeader
        title="נגישות"
        subtitle="אנחנו שואפים לממשק פשוט, קריא ונוח לשימוש."
        rightBadge={<Badge variant="light">נגישות</Badge>}
      />

      <SectionCard title="עקרונות" subtitle="מה אנחנו מנסים לשמור לאורך כל הדפים.">
        <List spacing="xs">
          <List.Item>טקסטים קצרים וברורים, היררכיית כותרות מסודרת.</List.Item>
          <List.Item>ניגודיות טובה וריווח נוח.</List.Item>
          <List.Item>רכיבים סטנדרטיים של Mantine (ידידותיים לקוראי מסך).</List.Item>
        </List>
      </SectionCard>

      <Card withBorder radius="xl" p="lg">
        <Title order={4}>דיווח בעיה</Title>
        <Text c="dimmed" size="sm">
          אם נתקלת בבעיה בנגישות (טקסט קטן מדי, צבעים, ניווט מקלדת וכו׳) — עדכן אותי ואכוון אותך לשיפור נקודתי.
        </Text>
      </Card>

      <SoftDisclaimer />
    </Stack>
  );
}
