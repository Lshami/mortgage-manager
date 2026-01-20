"use client";

import { Badge, Card, Divider, Group, List, Stack, Text, Title } from "@mantine/core";
import PageHeader from "../components/ui/PageHeader";
import SectionCard from "../components/ui/SectionCard";
import SoftDisclaimer from "../components/ui/SoftDisclaimer";

export default function AboutPage() {
  return (
    <Stack gap="lg">
      <PageHeader
        title="אודות"
        subtitle="Mortgage Manager הוא כלי ניהול ומעקב למשכנתה — לשמירת מידע, התרעות ואינדיקציות."
        rightBadge={<Badge variant="light">מידע</Badge>}
      />

      <SectionCard title="מה האפליקציה עושה" subtitle="ניהול לאורך זמן, בצורה פשוטה וברורה.">
        <List spacing="xs">
          <List.Item>
            שומרת תמהיל מסלולים (מקומי בדפדפן בלבד).
          </List.Item>
          <List.Item>
            מציגה התרעות סביב תחנות ותדירות בדיקה.
          </List.Item>
          <List.Item>
            מציגה אינדיקציות וחישובים תיאוריים בסיכום (למשל: החזר חודשי משוער, ריכוז תחנות).
          </List.Item>
        </List>
      </SectionCard>

      <SectionCard title="מה האפליקציה לא עושה" subtitle="שקיפות חשוב לנו יותר מהבטחות.">
        <List spacing="xs">
          <List.Item>לא מספקת ייעוץ משכנתאות/פיננסי/משפטי.</List.Item>
          <List.Item>לא מבטיחה חיסכון ולא ממליצה מה “כדאי” לעשות.</List.Item>
          <List.Item>לא שולחת נתונים לשרת (ברירת מחדל: שמירה מקומית).</List.Item>
        </List>
      </SectionCard>

      <Card withBorder radius="xl" p="lg">
        <Group justify="space-between" align="flex-start">
          <div>
            <Title order={4}>פרטיות</Title>
            <Text c="dimmed" size="sm">
              הנתונים נשמרים בדפדפן המקומי. אם תמחוק נתוני דפדפן/LocalStorage — המידע יימחק.
            </Text>
          </div>
          <Badge variant="light">Local</Badge>
        </Group>

        <Divider my="sm" />

        <Text c="dimmed" size="sm">
          אפשר לייצא/לייבא נתונים דרך מסך ההגדרות (אם הוספת/תוסיף שם את האפשרות).
        </Text>
      </Card>

      <SoftDisclaimer />
    </Stack>
  );
}
