"use client";

import {
  Badge,
  Button,
  Card,
  Container,
  Grid,
  Group,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from "@mantine/core";

function FeatureCard({
  title,
  desc,
  icon,
}: {
  title: string;
  desc: string;
  icon: React.ReactNode;
}) {
  return (
    <Card withBorder radius="lg" p="lg" style={{ height: "100%" }}>
      <Group align="flex-start" gap="md">
        <ThemeIcon radius="xl" size={42} variant="light">
          {icon}
        </ThemeIcon>
        <div>
          <Text fw={800} size="lg">
            {title}
          </Text>
          <Text c="dimmed">{desc}</Text>
        </div>
      </Group>
    </Card>
  );
}

// אייקונים פשוטים בלי ספריות חיצוניות (SVG inline)
const BellIcon = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <path
      d="M12 22a2.5 2.5 0 0 0 2.45-2H9.55A2.5 2.5 0 0 0 12 22Z"
      stroke="currentColor"
      strokeWidth="2"
    />
    <path
      d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 7h18s-3 0-3-7Z"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    />
  </svg>
);

const ShieldIcon = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <path
      d="M12 2 20 6v6c0 5-3.4 9.4-8 10-4.6-.6-8-5-8-10V6l8-4Z"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    />
  </svg>
);

const ListIcon = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
    <path
      d="M8 6h13M8 12h13M8 18h13"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <path
      d="M3.5 6h.01M3.5 12h.01M3.5 18h.01"
      stroke="currentColor"
      strokeWidth="4"
      strokeLinecap="round"
    />
  </svg>
);

export default function HomePage() {
  return (
    <Container size="lg">
      <Stack gap="xl">
        {/* HERO */}
        <Card
          radius="xl"
          p="xl"
          withBorder
          style={{
            background:
              "linear-gradient(135deg, var(--mantine-color-indigo-0), var(--mantine-color-gray-0))",
            border: "1px solid var(--mantine-color-gray-2)",
          }}
        >
          <Grid align="center" gutter="xl">
            <Grid.Col span={{ base: 12, md: 7 }}>
              <Stack gap="sm">
                <Group gap="sm">
                  <Badge variant="filled">MVP</Badge>
                  <Badge variant="light">ללא חישובים</Badge>
                  <Badge variant="light">ללא ייעוץ</Badge>
                </Group>

                <Title order={1} style={{ lineHeight: 1.1 }}>
                  לנהל משכנתה לאורך זמן — בצורה פשוטה וברורה
                </Title>

                <Text c="dimmed" size="lg">
                  אחרי שלוקחים משכנתה, רוב האנשים נשארים לבד. כאן אתה מכניס את
                  התמהיל שלך, ומקבל תזכורות והתרעות סביב תחנות שינוי ובדיקות
                  תקופתיות — בלי להסתבך.
                </Text>

                <Group mt="sm">
                  <Button size="md" component="a" href="/mortgage/new">
                    יצירת משכנתה
                  </Button>
                  <Button size="md" variant="default" component="a" href="/alerts">
                    מעבר להתרעות
                  </Button>
                  <Button size="md" variant="light" component="a" href="/mortgage/summary">
                    סיכום
                  </Button>
                </Group>

                <Text c="dimmed" size="sm">
                  * ההתרעות מיועדות לתזכורת ובדיקת נתונים בלבד ואינן ייעוץ משכנתה
                  או המלצה לפעולה.
                </Text>
              </Stack>
            </Grid.Col>

            <Grid.Col span={{ base: 12, md: 5 }}>
              <Card radius="xl" p="lg" withBorder style={{ background: "white" }}>
                <Stack gap="md">
                  <Group justify="space-between">
                    <Text fw={800}>מה יש באפליקציה?</Text>
                    <Badge variant="light">מקומי בדפדפן</Badge>
                  </Group>

                  <Card withBorder radius="lg" p="md">
                    <Group justify="space-between" align="flex-start">
                      <div>
                        <Text fw={700}>תמהיל (מסלולים)</Text>
                        <Text c="dimmed" size="sm">
                          פריים / קבועה / משתנה כל 5 / ועוד
                        </Text>
                      </div>
                      <Badge>1</Badge>
                    </Group>
                  </Card>

                  <Card withBorder radius="lg" p="md">
                    <Group justify="space-between" align="flex-start">
                      <div>
                        <Text fw={700}>תחנות שינוי</Text>
                        <Text c="dimmed" size="sm">
                          התרעות לפני/אחרי תאריך תחנה
                        </Text>
                      </div>
                      <Badge>2</Badge>
                    </Group>
                  </Card>

                  <Card withBorder radius="lg" p="md">
                    <Group justify="space-between" align="flex-start">
                      <div>
                        <Text fw={700}>בדיקה תקופתית</Text>
                        <Text c="dimmed" size="sm">
                          לפי תדירות עדכון שתבחר
                        </Text>
                      </div>
                      <Badge>3</Badge>
                    </Group>
                  </Card>
                </Stack>
              </Card>
            </Grid.Col>
          </Grid>
        </Card>

        {/* FEATURES */}
        <Grid gutter="md">
          <Grid.Col span={{ base: 12, md: 4 }}>
            <FeatureCard
              title="התרעות סביב תחנות"
              desc="מסלולים משתנים (לא פריים) יכולים לכלול תאריך תחנה. תקבל תזכורת לפני וגם לאחר תאריך התחנה."
              icon={BellIcon}
            />
          </Grid.Col>

          <Grid.Col span={{ base: 12, md: 4 }}>
            <FeatureCard
              title="ממשק מקצועי ופשוט"
              desc="בחירת מסלול קובעת את השדות המתאימים (למשל: פריים בלי תאריך תחנה). פחות טעויות, יותר סדר."
              icon={ListIcon}
            />
          </Grid.Col>

          <Grid.Col span={{ base: 12, md: 4 }}>
            <FeatureCard
              title="שקיפות ואחריות מוגבלת"
              desc="האפליקציה לא נותנת ייעוץ ולא מבטיחה חיסכון. היא עוזרת לך לנהל מידע ותזכורות בצורה מסודרת."
              icon={ShieldIcon}
            />
          </Grid.Col>
        </Grid>

        {/* FOOTER NOTE */}
        <Card withBorder radius="lg" p="lg">
          <Text fw={800}>טיפ לשימוש נכון</Text>
          <Text c="dimmed">
            כדי לקבל התרעות טובות, כדאי להזין לכל מסלול משתנה “תאריך תחנה הבא” אם
            ידוע. לפריים אין תחנה בתאריך קבוע, ולכן זה לא נדרש.
          </Text>
        </Card>
      </Stack>
    </Container>
  );
}
