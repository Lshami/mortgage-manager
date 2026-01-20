import { NextResponse } from "next/server";

export async function GET() {
  try {
    const res = await fetch("https://boi.org.il/PublicApi/GetInterest", {
      cache: "no-store",
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: `BOI error ${res.status}` },
        { status: 502 }
      );
    }

    const data = await res.json();

    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { error: "Failed to reach Bank of Israel" },
      { status: 500 }
    );
  }
}
