"use client";

import { Tooltip, UnstyledButton, rem } from "@mantine/core";

export default function InfoTip({
  label,
  width = 260,
}: {
  label: string;
  width?: number;
}) {
  return (
    <Tooltip label={label} withArrow multiline w={width}>
      <UnstyledButton
        type="button"
        aria-label="מידע"
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          width: rem(26),
          height: rem(26),
          borderRadius: rem(999),
          border: "1px solid var(--mantine-color-gray-3)",
          background: "var(--mantine-color-gray-0)",
          cursor: "help",
          lineHeight: 1,
          fontSize: rem(14),
        }}
      >
        ℹ️
      </UnstyledButton>
    </Tooltip>
  );
}
