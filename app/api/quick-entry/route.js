import { NextResponse } from "next/server";
import { verifyRemindersKey } from "../../../lib/icalSync";
import { importQuickEntry } from "../../../lib/cardCharges";

// רישום מהיר מקיצור באייפון. מחזיר טקסט פשוט, כדי שהקיצור יוכל להציג אותו ישר בהתראה.
const reply = (text, status = 200) =>
  new NextResponse(text, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });

export async function POST(request) {
  const auth = request.headers.get("authorization") || "";
  let body;
  try {
    body = await request.json();
  } catch {
    return reply("בקשה לא תקינה", 400);
  }
  const key = auth.replace(/^Bearer\s+/i, "") || body?.key;
  if (!(await verifyRemindersKey(key))) return reply("מפתח לא תקין", 401);
  try {
    const tx = await importQuickEntry(body?.text);
    if (!tx) return reply("לא מצאתי סכום. כתוב למשל: 50 קפה, או +3500 אירוע", 400);
    const kind = tx.type === "income" ? "הכנסה" : "הוצאה";
    return reply(`✓ נרשמה ${kind}: ₪${tx.amount.toLocaleString("he-IL")} · ${tx.category}${tx.note ? ` · ${tx.note}` : ""}`);
  } catch {
    return reply("שגיאה בשמירה, נסה שוב", 500);
  }
}
