"use client";

import { Card, Stack, Title, Text, List, Button } from "@mantine/core";

export default function AccessibilityPage() {
  return (
    <Stack gap="md">
      <div>
        <Title order={1}>הצהרת נגישות</Title>
        <Text c="dimmed">
          אנו פועלים להנגשת האתר/האפליקציה בהתאם לדין החל במדינת ישראל.
        </Text>
      </div>

      <Card withBorder radius="lg" p="lg">
        <Stack gap="sm">
          <Title order={3}>הנגשת האתר</Title>
          <Text>
            מטרתנו היא לאפשר שימוש נוח ונגיש לכלל המשתמשים, לרבות אנשים עם מוגבלויות.
            אם נתקלת בקושי בגלישה או בשימוש, נשמח לקבל פניה ולנסות לסייע.
          </Text>

          <Title order={4}>מה נעשה באתר</Title>
          <List spacing="xs">
            <List.Item>שימוש במבנה עמודים ברור וכותרות.</List.Item>
            <List.Item>טקסטים קריאים והיררכיה ויזואלית.</List.Item>
            <List.Item>ניווט עקבי בכל המסכים.</List.Item>
            <List.Item>תמיכה בסיסית בשימוש מקלדת בדפדפן.</List.Item>
          </List>

          <Title order={4}>פניה בנושא נגישות</Title>
          <Text>
            כדי שנוכל לטפל בפניה, מומלץ לציין: מה הפעולה שניסית לבצע, באיזה מסך, באיזה דפדפן/מכשיר,
            ותיאור התקלה.
          </Text>

          <Text c="dimmed" size="sm">
            יש לעדכן כאן פרטי קשר אמיתיים של האחראי/ת נגישות (שם/אימייל/טלפון) לפני פרסום.
          </Text>

          <Button variant="default" component="a" href="/">
            חזרה לבית
          </Button>
        </Stack>
      </Card>
    </Stack>
  );
}
