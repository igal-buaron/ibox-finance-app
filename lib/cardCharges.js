// קליטת חיובי אשראי מהאייפון (אוטומציית "עסקה" של הארנק) כהוצאות באפליקציה
import { redis } from "./redis";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "./theme";

const TX_KEY = "ibox:tx";

// מילות מפתח בשם בית העסק -> קטגוריה. בלי התאמה נכנס ל"הוצאה פרטית אחרת", ואפשר לתקן באפליקציה.
const MERCHANT_RULES = [
  ["דלק ורכב עסקי", ["sonol", "סונול", "paz", "פז", "delek", "דלק", "dor alon", "דור אלון", "ten ", "yellow", "ילו", "מוסך", "garage"]],
  ["תחבורה", ["rav kav", "רב קו", "רב-קו", "gett", "uber", "pango", "פנגו", "cellopark", "סלופארק", "חניה", "חניון", "parking", "רכבת", "israel railways", "moovit"]],
  ["אוכל", ["aroma", "ארומה", "cafe", "קפה", "coffee", "pause", "super", "סופר", "שופרסל", "shufersal", "רמי לוי", "rami levy", "victory", "ויקטורי", "יוחננוף", "yochananof", "אושר עד", "osher ad", "מסעדה", "pizza", "פיצה", "burger", "בורגר", "mcdonald", "wolt", "וולט", "10bis", "תן ביס", "מאפה", "bakery", "am:pm", "tiv taam", "טיב טעם"]],
  ["בריאות", ["pharm", "פארם", "מרקחת", "מכבי", "maccabi", "כללית", "clalit", "מאוחדת", "לאומית", "dental", "שיניים"]],
  ["בילויים ופנאי", ["betting", "winner", "ווינר", "cinema", "סינמה", "yes planet", "lev ", "netflix", "spotify", "apple.com", "steam", "playstation", "בר ", " bar", "pub", "פאב"]],
  ["בית ומשק בית", ["ikea", "איקאה", "ace", "home center", "הום סנטר", "electra", "חשמל", "kravitz", "קרביץ", "office depot", "אופיס דיפו", "max stock", "מקס סטוק"]],
];

export function categorizeMerchant(merchant) {
  const text = ` ${String(merchant || "").toLowerCase()} `;
  for (const [category, words] of MERCHANT_RULES) {
    if (words.some((w) => text.includes(w.toLowerCase()))) return category;
  }
  return "הוצאה פרטית אחרת";
}

function israelDate(d = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jerusalem",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(d);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day}`;
}

// הסכום מגיע מהקיצור כטקסט, למשל "₪20.00" או "20,00 ₪"
export function parseAmount(raw) {
  if (typeof raw === "number") return raw > 0 ? raw : 0;
  let s = String(raw || "").replace(/[^\d.,]/g, "");
  if (/,\d{2}$/.test(s) && !s.includes(".")) s = s.replace(",", ".");
  const n = parseFloat(s.replace(/,/g, ""));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0;
}

export function buildCardTransaction({ amount, merchant, card, date }, now = new Date()) {
  const value = parseAmount(amount);
  const name = String(merchant || "").trim();
  if (!value) return null;
  const category = categorizeMerchant(name);
  const tag = EXPENSE_CATEGORIES.find((c) => c.name === category)?.tag || "פרטי";
  const day = date && /^\d{4}-\d{2}-\d{2}/.test(date) ? String(date).slice(0, 10) : israelDate(now);
  // מזהה קבוע לפי בית עסק, סכום ודקה - כדי שהרצה כפולה של הקיצור לא תיצור כפילות
  const minute = Math.floor(now.getTime() / 60000);
  const base = `${name}|${value}|${minute}`;
  let hash = 0;
  for (let i = 0; i < base.length; i++) hash = (hash * 31 + base.charCodeAt(i)) >>> 0;
  return {
    id: `card_${hash.toString(36)}`,
    type: "expense",
    amount: value,
    category,
    tag,
    date: day,
    note: [name || "חיוב באשראי", card ? `(${String(card).trim()})` : ""].filter(Boolean).join(" "),
    source: "card",
  };
}

export async function importCardCharge(payload) {
  const tx = buildCardTransaction(payload || {});
  if (!tx) return { ok: false, error: "חסר סכום" };
  await redis.hset(TX_KEY, { [tx.id]: JSON.stringify(tx) });
  return { ok: true, id: tx.id, amount: tx.amount, category: tx.category };
}

// רישום מהיר משורה אחת שנכתבה בקיצור באייפון, למשל "50 קפה" או "+3500 אירוע כהן".
// פלוס בהתחלה, או המילה "הכנסה"/"קיבלתי" - הכנסה. אחרת - הוצאה.
export function parseQuickEntry(rawText, now = new Date()) {
  const text = String(rawText || "").trim();
  const numberMatch = text.match(/\d[\d,]*(?:\.\d+)?/);
  if (!numberMatch) return null;
  const amount = parseAmount(numberMatch[0]);
  if (!amount) return null;
  const isIncome = /^\s*\+/.test(text) || /(הכנסה|הכנסות|קיבלתי|התקבל|משכורת)/.test(text);
  const description = text
    .replace(numberMatch[0], " ")
    .replace(/^[\s+\-]+/, "")
    .replace(/(^|\s)(₪|ש"ח|שח|שקל|שקלים)(?=\s|$)/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  let category;
  let tag;
  if (isIncome) {
    category = /משכורת/.test(text) ? "משכורת" : /אירוע/.test(text) ? "הכנסה מאירוע" : "הכנסה עסקית אחרת";
    tag = INCOME_CATEGORIES.find((c) => c.name === category)?.tag || "עסקי";
  } else {
    category = categorizeMerchant(description);
    tag = EXPENSE_CATEGORIES.find((c) => c.name === category)?.tag || "פרטי";
  }

  const base = `${text}|${Math.floor(now.getTime() / 60000)}`;
  let hash = 0;
  for (let i = 0; i < base.length; i++) hash = (hash * 31 + base.charCodeAt(i)) >>> 0;
  return {
    id: `quick_${hash.toString(36)}`,
    type: isIncome ? "income" : "expense",
    amount,
    category,
    tag,
    date: israelDate(now),
    note: description,
    source: "quick",
  };
}

export async function importQuickEntry(text) {
  const tx = parseQuickEntry(text);
  if (!tx) return null;
  await redis.hset(TX_KEY, { [tx.id]: JSON.stringify(tx) });
  return tx;
}
