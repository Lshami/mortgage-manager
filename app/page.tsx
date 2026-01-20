"use client";

import { Badge, Button, Card, Grid, Group, Stack, Text, Title } from "@mantine/core";
import PageHeader from "./components/ui/PageHeader";
import SectionCard from "./components/ui/SectionCard";
import StatCard from "./components/ui/StatCard";
import SoftDisclaimer from "./components/ui/SoftDisclaimer";

export default function HomePage() {
  return (
    <Stack gap="xl">
      <PageHeader
        title="מנהלים משכנתה חכם"
        subtitle="ניהול לאורך חיי המשכנתה חשוב לא פחות מבחירת המסלולים. כאן שומרים תמהיל, מקבלים התרעות, ועוקבים עם אינדיקציות."
        rightBadge={<Badge variant="light">גרסה מוקדמת</Badge>}
      />

      <Card
        withBorder
        radius="xl"
        p="xl"
        style={{
          background:
            "linear-gradient(135deg, rgba(79,70,229,0.10), rgba(255,255,255,0.85))",
          border: "1px solid var(--mantine-color-gray-2)",
        }}
      >
        <Grid align="center" gutter="xl">
          <Grid.Col span={{ base: 12, md: 7 }}>
            <Stack gap="sm">
              <Group gap="sm">
                <Badge variant="filled">ניהול ומעקב</Badge>
                <Badge variant="light">אינדיקציות</Badge>
                <Badge variant="light">התרעות</Badge>
              </Group>

              <Title order={2} style={{ lineHeight: 1.15 }}>
                פשוט להזין · קל לעקוב · ברור לדעת מתי לבדוק
              </Title>

              <Text c="dimmed" size="lg">
                מזינים את פרטי המשכנתה והתמהיל, ומקבלים תזכורות סביב תחנות ותדירות בדיקה — עם חישובים תיאוריים ואינדיקציות,
                בלי הבטחות ובלי המלצות פעולה.
              </Text>

              <Group mt="sm">
                <Button size="md" component="a" href="/mortgage/new">
                  יצירת משכנתה
                </Button>
                <Button size="md" variant="default" component="a" href="/mortgage/summary">
                  סיכום
                </Button>
                <Button size="md" variant="light" component="a" href="/alerts">
                  התרעות
                </Button>
              </Group>

              <Text c="dimmed" size="sm">
                האפליקציה היא כלי ניהול ומעקב — <b>אינה מחליפה ייעוץ מקצועי</b>.
              </Text>
            </Stack>
          </Grid.Col>

          <Grid.Col span={{ base: 12, md: 5 }}>
            <SectionCard
              title="מה יש באפליקציה?"
              subtitle="הכל נשמר מקומית בדפדפן"
              right={<Badge variant="light">מקומי</Badge>}
            >
              <Stack gap="md">
                <StatCard label="1) תמהיל (מסלולים)" value="שמור ומעודכן" hint="פריים / קבועה / משתנות / צמוד / לא צמוד" />
                <StatCard label="2) התרעות סביב תחנות" value="לפני ואחרי" hint="תזכורות סביב תאריך תחנה למסלולים משתנים" />
                <StatCard label="3) אינדיקציות בסיכום" value="שקיפות" hint="חישובים תיאוריים + בדיקות איכות נתונים" />
              </Stack>
            </SectionCard>
          </Grid.Col>
        </Grid>
      </Card>

      <SoftDisclaimer />
    </Stack>
  );
}
