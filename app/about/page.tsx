"use client";

import {
  Badge,
  Card,
  Container,
  Divider,
  Group,
  Stack,
  Text,
  Title,
} from "@mantine/core";

export default function AboutPage() {
  return (
    <Container size="md">
      <Stack gap="xl">
        <Group gap="sm">
          <Title order={1}>אודות האפליקציה</Title>
          <Badge variant="light">MVP</Badge>
        </Group>

        <Card withBorder radius="lg" p="lg">
          <Title order={3}>מה מטרת האפליקציה?</Title>
          <Text mt="sm">
            האפליקציה נועדה לעזור ללווים לנהל את <b>המידע</b> של המשכנתה שלהם לאורך
            זמן, בצורה מסודרת וברורה.
          </Text>
          <Text c="dimmed" mt="sm">
            לאחר לקיחת משכנתה, רבים מהלווים אינם מקבלים ליווי שוטף. האפליקציה
            מאפשרת להזין את תמהיל המשכנתה, לקבל תזכורות סביב תחנות שינוי, ולבצע
            בדיקות תקופתיות — ללא חישובים וללא ייעוץ.
          </Text>
        </Card>

        <Card withBorder radius="lg" p="lg">
          <Title order={3}>אחריות מוגבלת והיעדר ייעוץ</Title>
          <Divider my="sm" />

          <Text>• האפליקציה <b>אינה מספקת ייעוץ משכנתאות</b>, ייעוץ פיננסי או המלצה לפעולה.</Text>
          <Text mt="xs">• כל המידע וההתרעות נועדו לצורכי <b>תזכורת וניהול מידע בלבד</b>.</Text>
          <Text mt="xs">
            • האחריות לקבלת החלטות, ביצוע מיחזור, שינוי תנאים או פנייה לגורם מקצועי — חלה <b>אך ורק על המשתמש</b>.
          </Text>
          <Text mt="xs" c="dimmed">
            שימוש באפליקציה מהווה הסכמה לכך שהמפתח ו/או בעלי האפליקציה אינם אחראים לכל נזק, הפסד או תוצאה
            הנובעים מהסתמכות על המידע המוצג בה.
          </Text>
        </Card>

        <Card withBorder radius="lg" p="lg">
          <Title order={3}>שמירת נתונים ופרטיות</Title>
          <Divider my="sm" />
          <Text>• הנתונים נשמרים <b>מקומית בדפדפן</b> של המשתמש בלבד (Local Storage).</Text>
          <Text mt="xs">• אין שרת, אין מסד נתונים חיצוני, ואין העברת מידע לגורם שלישי.</Text>
          <Text mt="xs" c="dimmed">מחיקת נתוני הדפדפן או מעבר למכשיר אחר תגרום לאובדן הנתונים.</Text>
        </Card>

        <Card withBorder radius="lg" p="lg">
          <Title order={3}>הצהרת נגישות</Title>
          <Divider my="sm" />

          <Text>
            האפליקציה שואפת לעמוד בדרישות תקנות שוויון זכויות לאנשים עם מוגבלות (נגישות לשירות), תשע״ג–2013,
            ובהתאם להנחיות WCAG 2.1 ברמה AA ככל הניתן.
          </Text>

          <Text mt="sm">• שימוש בצבעים בעלי ניגודיות מספקת</Text>
          <Text>• מבנה כותרות תקני</Text>
          <Text>• אפשרות ניווט באמצעות מקלדת</Text>
          <Text>• טקסטים ברורים וקריאים</Text>

          <Text mt="sm" c="dimmed">
            אם נתקלת בבעיה בנושא נגישות — ניתן לפנות למפתח האפליקציה לצורך שיפור ותיקון.
          </Text>
        </Card>

        <Card withBorder radius="lg" p="lg">
          <Title order={3}>סטטוס המוצר</Title>
          <Divider my="sm" />
          <Text>זהו <b>MVP</b> (גרסה ראשונית). בעתיד ייתכן שיוספו:</Text>
          <Text mt="xs">• חישובים מתקדמים (באישור המשתמש)</Text>
          <Text>• השוואות תרחישים</Text>
          <Text>• חיבור ליועצים חיצוניים (באופן אופציונלי)</Text>
        </Card>
      </Stack>
    </Container>
  );
}
