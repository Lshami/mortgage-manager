import { NextResponse } from "next/server";
import * as XLSX from "xlsx";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Kind = "linked" | "unlinked";

function isKind(v: string | null): v is Kind {
  return v === "linked" || v === "unlinked";
}

function getSourceUrl(kind: Kind) {
  if (kind === "linked") return "https://www.boi.org.il/boi_files/Pikuah/pribmash.xls";
  return "https://www.boi.org.il/boi_files/Pikuah/mashfix.xls";
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

function looksLikeRate(n: number) {
  return Number.isFinite(n) && n > 0 && n < 30;
}

function normalizeString(v: unknown): string {
  if (v === null || v === undefined) return "";
  return String(v)
    .replace(/\u00A0/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function toNumberMaybe(v: unknown): number | null {
  if (v === null || v === undefined) return null;

  if (typeof v === "number" && Number.isFinite(v)) return v;

  if (typeof v === "string") {
    const s = v
      .replace(/\u00A0/g, " ")
      .replace(/%/g, "")
      .replace(/,/g, "")
      .trim();
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  }

  return null;
}

/**
 * מאתר "Average/ממוצע" בבלוק העליון-שמאלי ומחזיר את הערך המספרי שמתחתיו.
 * לא מניחים שזה בעמודה A: מוצאים את עמודת הכותרת, ואז מחפשים מספר מתחת,
 * ואם לא — מנסים כמה עמודות ימינה.
 */
function extractAvgRateFromTopLeftAverageBlock(sheet: XLSX.WorkSheet): {
  avgRatePercent: number | null;
  debug: any;
} {
  const rows = XLSX.utils.sheet_to_json<any[]>(sheet, {
    header: 1,
    defval: null,
    blankrows: false,
    raw: false,
  });

  if (!rows || rows.length === 0) {
    return { avgRatePercent: null, debug: { reason: "empty sheet_to_json" } };
  }

  const MAX_SCAN_ROWS = Math.min(rows.length, 180);
  const MAX_SCAN_COLS = 18;

  // 1) ננסה לזהות "שורת אזור" שמצביעה על התיבה הנכונה
  const sectionNeedles = [
    "average rate of interest on",
    "average rate of interest",
    "הריבית הממוצעת",
    "ריבית ממוצעת",
    "ממוצע",
    "average",
  ];

  let sectionRowIndex: number | null = null;
  for (let r = 0; r < Math.min(MAX_SCAN_ROWS, 120); r++) {
    const row = rows[r];
    if (!Array.isArray(row)) continue;

    const maxC = Math.min(row.length, MAX_SCAN_COLS);
    for (let c = 0; c < maxC; c++) {
      const s = normalizeString(row[c]);
      if (!s) continue;
      if (sectionNeedles.some((needle) => s.includes(needle))) {
        sectionRowIndex = r;
        break;
      }
    }
    if (sectionRowIndex !== null) break;
  }

  const startR = sectionRowIndex !== null ? Math.max(0, sectionRowIndex - 5) : 0;
  const endR = Math.min(MAX_SCAN_ROWS - 1, startR + 120);

  // 2) למצוא את התא שבו מופיע Average/ממוצע
  let avgLabelRow: number | null = null;
  let avgLabelCol: number | null = null;

  for (let r = startR; r <= endR; r++) {
    const row = rows[r];
    if (!Array.isArray(row)) continue;

    const maxC = Math.min(row.length, MAX_SCAN_COLS);
    for (let c = 0; c < maxC; c++) {
      const s = normalizeString(row[c]);
      if (!s) continue;

      // "ממוצע" / "average"
      if (s === "average" || s.includes("average") || s.includes("ממוצע")) {
        avgLabelRow = r;
        avgLabelCol = c;
        break;
      }
    }
    if (avgLabelRow !== null) break;
  }

  if (avgLabelRow === null || avgLabelCol === null) {
    return {
      avgRatePercent: null,
      debug: {
        mode: "avg_label_not_found_in_top_left_block",
        rowsLength: rows.length,
        sectionRowIndex,
        searchedRows: { startR, endR },
        maxScan: { rows: MAX_SCAN_ROWS, cols: MAX_SCAN_COLS },
      },
    };
  }

  // 3) ערך ראשון מתחת באותה עמודה
  const DOWN_WINDOW = 30;
  for (let r = avgLabelRow + 1; r <= Math.min(rows.length - 1, avgLabelRow + DOWN_WINDOW); r++) {
    const row = rows[r];
    if (!Array.isArray(row)) continue;
    const n = toNumberMaybe(row[avgLabelCol]);
    if (n !== null && looksLikeRate(n)) {
      return {
        avgRatePercent: round2(n),
        debug: {
          mode: "value_under_average_same_column",
          avgLabelRow,
          avgLabelCol,
          valueRow: r,
          valueCol: avgLabelCol,
          sectionRowIndex,
          rowsLength: rows.length,
        },
      };
    }
  }

  // 4) אם לא נמצא, ננסה עמודות סמוכות ימינה
  const RIGHT_COLS_TO_TRY = 8;
  for (let dc = 1; dc <= RIGHT_COLS_TO_TRY; dc++) {
    const col = avgLabelCol + dc;
    for (let r = avgLabelRow + 1; r <= Math.min(rows.length - 1, avgLabelRow + DOWN_WINDOW); r++) {
      const row = rows[r];
      if (!Array.isArray(row)) continue;
      const n = toNumberMaybe(row[col]);
      if (n !== null && looksLikeRate(n)) {
        return {
          avgRatePercent: round2(n),
          debug: {
            mode: "value_under_average_adjacent_column",
            avgLabelRow,
            avgLabelCol,
            valueRow: r,
            valueCol: col,
            triedOffset: dc,
            sectionRowIndex,
            rowsLength: rows.length,
          },
        };
      }
    }
  }

  return {
    avgRatePercent: null,
    debug: {
      mode: "average_found_but_no_value_below",
      avgLabelRow,
      avgLabelCol,
      sectionRowIndex,
      rowsLength: rows.length,
    },
  };
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const kindParam = searchParams.get("kind");

  if (!isKind(kindParam)) {
    return NextResponse.json(
      { error: 'Missing/invalid "kind". Use ?kind=linked or ?kind=unlinked' },
      { status: 400 }
    );
  }

  const kind: Kind = kindParam;
  const sourceUrl = getSourceUrl(kind);

  try {
    const res = await fetch(sourceUrl, { cache: "no-store" });

    if (!res.ok) {
      return NextResponse.json(
        { error: `Failed to fetch source file (${res.status})`, kind, sourceUrl },
        { status: 502 }
      );
    }

    const ab = await res.arrayBuffer();
    const buf = Buffer.from(ab);

    const wb = XLSX.read(buf, { type: "buffer" });

    if (!wb.SheetNames || wb.SheetNames.length === 0) {
      return NextResponse.json(
        { error: "No sheets found in workbook", kind, sourceUrl },
        { status: 500 }
      );
    }

    // ✅ חדש: נסרוק את כל הגיליונות עד שנמצא ערך תקין
    const perSheetDebug: Record<string, any> = {};
    for (const sheetName of wb.SheetNames) {
      const sheet = wb.Sheets[sheetName];
      if (!sheet) continue;

      const out = extractAvgRateFromTopLeftAverageBlock(sheet);
      perSheetDebug[sheetName] = out.debug;

      if (out.avgRatePercent !== null) {
        return NextResponse.json({
          kind,
          avgRatePercent: out.avgRatePercent,
          asOf: null,
          sourceUrl,
          debug: { selectedSheet: sheetName, ...out.debug },
        });
      }
    }

    return NextResponse.json(
      {
        error: "Could not locate avg rate in any sheet (Average block top-left)",
        kind,
        sourceUrl,
        debug: perSheetDebug,
      },
      { status: 500 }
    );
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json({ error: msg, kind, sourceUrl }, { status: 500 });
  }
}
