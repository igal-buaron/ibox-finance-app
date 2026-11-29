import { NextResponse } from "next/server";
import { verifyRemindersKey } from "../../../lib/icalSync";
import { importCardCharge } from "../../../lib/cardCharges";

// נקודת קליטה לאוטומציית "עסקה" בארנק של האייפון: כל תשלום באשראי נכנס כהוצאה.
// משתמש באותו מפתח סודי של קיצור התזכורות.
export async function POST(request) {
  const auth = request.headers.get("authorization") || "";
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "בקשה לא תקינה" }, { status: 400 });
  }
  const key = auth.replace(/^Bearer\s+/i, "") || body?.key;
  if (!(await verifyRemindersKey(key))) {
    return NextResponse.json({ error: "מפתח לא תקין" }, { status: 401 });
  }
  try {
    const result = await importCardCharge(body);
    return NextResponse.json(result, { status: result.ok ? 200 : 400 });
  } catch {
    return NextResponse.json({ error: "שגיאה בשמירת החיוב" }, { status: 500 });
  }
}
