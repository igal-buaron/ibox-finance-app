import React from "react";
import { fmtDate } from "../lib/theme";

// פרטי העסק שמופיעים על גבי כל הצעת מחיר
export const BUSINESS = {
  name: "I-BOX EVENTS",
  tagline: "אטרקציות ובידור לאירועים",
  ownerName: "יגאל בוארון",
  email: "iboxattraction@gmail.com",
  phone: "052-8606446",
  companyId: "325187193",
};

export const DEFAULT_TERMS = [
  "אין צורך במקדמה.",
  "התשלום המלא יבוצע עד שבוע לאחר האירוע.",
  "ביטול עד שבועיים לפני מועד האירוע - ללא חיוב. ביטול לאחר מכן - חייב בגובה 50% מסכום ההצעה.",
  "במקרה של כוח עליון, מלחמה, מצב חירום או הנחיות רשויות המונעות את קיום האירוע - הביטול לא יהיה כרוך בתשלום כלל, בכל מועד.",
  'המחיר כולל מע"מ כדין.',
  "ההצעה תקפה ל-14 יום ממועד הוצאתה.",
];

export const fmtILS = (n) => `₪${Math.round(n || 0).toLocaleString("he-IL")}`;

const INK = "#111111";
const GOLD = "#C9A227";
const GOLD_TEXT = "#A88414";
const CARD = "#F4F1EA";
const MUTED = "#6B665C";
const LINE = "#E6E1D6";
const GREEN = "#2E7D32";

const fmtDots = (d) => (d ? fmtDate(d).replace(/\//g, ".") : "");
const hoursOf = (it) => (it.hoursFrom || it.hoursTo ? `${it.hoursFrom || "?"}–${it.hoursTo || "?"}` : "");

function InfoCard({ title, rows }) {
  return (
    <div style={{ flex: 1, minWidth: 0, backgroundColor: CARD, borderRadius: 8, padding: "12px 14px" }}>
      <p style={{ margin: "0 0 8px", fontSize: 12, fontWeight: 700, color: GOLD_TEXT }}>{title}</p>
      {rows
        .filter(([, value]) => value)
        .map(([label, value, ltr]) => (
          <p key={label} style={{ margin: "0 0 4px", fontSize: 13, lineHeight: 1.5 }}>
            <b>{label}:</b>{" "}
            {ltr ? <span dir="ltr" style={{ unicodeBidi: "isolate", whiteSpace: "nowrap" }}>{value}</span> : value}
          </p>
        ))}
    </div>
  );
}

// תוכן הצעת המחיר עצמה - משותף לתצוגה באפליקציה, לעמוד ששולחים ללקוח ולקובץ ה-PDF
export default function QuoteDocument({ quote, innerRef, width }) {
  const items = quote.items || [];
  const total = items.reduce((s, it) => s + (it.price || 0) * (it.quantity || 1), 0);
  // אם לכל הפריטים אותן שעות - מציגים אותן בפרטי האירוע, אחרת ליד כל פריט
  const hourRanges = [...new Set(items.map(hoursOf).filter(Boolean))];
  const sharedHours = hourRanges.length === 1 ? hourRanges[0] : "";
  const th = { padding: "9px 10px", fontSize: 12, fontWeight: 700, color: "#fff", textAlign: "right" };

  return (
    <div
      ref={innerRef}
      dir="rtl"
      style={{
        backgroundColor: "#fff",
        color: INK,
        borderRadius: width ? 0 : 16,
        border: width ? "none" : `1px solid ${LINE}`,
        padding: width ? "48px 56px" : "20px 18px",
        width: width || "auto",
        boxSizing: "border-box",
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12, paddingBottom: 10, borderBottom: `3px solid ${INK}`, marginBottom: 16 }}>
        <div>
          <p style={{ margin: 0, fontSize: width ? 34 : 24, fontWeight: 800, letterSpacing: 1, lineHeight: 1.1, direction: "ltr", textAlign: "right" }}>
            I-BOX <span style={{ color: GOLD }}>EVENTS</span>
          </p>
          <p style={{ margin: "4px 0 0", fontSize: 11, color: MUTED }}>{BUSINESS.tagline}</p>
        </div>
        <p style={{ margin: 0, fontSize: width ? 22 : 17, fontWeight: 800 }}>הצעת מחיר</p>
      </div>

      <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
        <InfoCard
          title="פרטי הלקוח"
          rows={[
            ["שם", quote.clientName],
            ["טלפון", quote.clientPhone, true],
          ]}
        />
        <InfoCard
          title="פרטי האירוע"
          rows={[
            ["סוג אירוע", quote.eventType],
            ["מקום", quote.location],
            ["תאריך", fmtDots(quote.date), true],
            ["שעות פעילות", sharedHours, true],
          ]}
        />
      </div>

      <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 14 }}>
        <thead>
          <tr style={{ backgroundColor: INK }}>
            <th style={th}>תיאור השירות</th>
            <th style={{ ...th, width: 48, textAlign: "center", borderRight: "1px solid #444" }}>כמות</th>
            <th style={{ ...th, width: 72, textAlign: "center", borderRight: "1px solid #444" }}>מחיר</th>
          </tr>
        </thead>
        <tbody>
          {items.map((it) => (
            <tr key={it.id} style={{ borderBottom: `1px solid ${LINE}`, verticalAlign: "top" }}>
              <td style={{ padding: "10px 10px 12px" }}>
                <p style={{ margin: "0 0 6px", fontSize: 13, fontWeight: 700 }}>{it.description}</p>
                {!sharedHours && hoursOf(it) && (
                  <p style={{ margin: "0 0 4px", fontSize: 12, color: MUTED }}>שעות פעילות: <span dir="ltr" style={{ unicodeBidi: "isolate" }}>{hoursOf(it)}</span></p>
                )}
                {(it.details || []).map((d, idx) => (
                  <p key={idx} style={{ margin: "0 0 3px", fontSize: 12, lineHeight: 1.5, display: "flex", gap: 6 }}>
                    <span>•</span>
                    <span>{d}</span>
                  </p>
                ))}
              </td>
              <td style={{ padding: "10px 4px", fontSize: 13, textAlign: "center" }}>{it.quantity || 1}</td>
              <td style={{ padding: "10px 4px", fontSize: 13, textAlign: "center", whiteSpace: "nowrap" }}>{fmtILS(it.price)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 20 }}>
        <div style={{ backgroundColor: INK, color: "#fff", borderRadius: 6, padding: "10px 16px" }}>
          <p style={{ margin: 0, fontSize: 16, fontWeight: 800, whiteSpace: "nowrap" }}>סה"כ לתשלום: {fmtILS(total)}</p>
          <p style={{ margin: "2px 0 0", fontSize: 10, color: "#ccc" }}>המחיר כולל מע"מ</p>
        </div>
      </div>

      <div style={{ marginBottom: 16 }}>
        <p style={{ margin: "0 0 8px", paddingBottom: 6, fontSize: 13, fontWeight: 800, borderBottom: `1px solid ${GOLD}` }}>תנאים</p>
        {[...DEFAULT_TERMS, ...(quote.notes ? [quote.notes] : [])].map((t, idx) => (
          <p key={idx} style={{ margin: "0 0 4px", fontSize: 12, lineHeight: 1.5, display: "flex", gap: 6 }}>
            <span>•</span>
            <span>{t}</span>
          </p>
        ))}
      </div>

      {(quote.signature || quote.status === "accepted") && (
        <div style={{ border: `1.5px solid ${GREEN}`, borderRadius: 6, padding: "10px 12px", marginBottom: 16 }}>
          <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: GREEN }}>
            ✔ {quote.signature ? "ההצעה אושרה ונחתמה על ידי הלקוח" : "ההצעה אושרה"}
            {quote.signedAt ? ` בתאריך ${fmtDots(quote.signedAt)}` : ""}
          </p>
          {quote.signature && (
            <img src={quote.signature} alt="חתימת הלקוח" style={{ display: "block", maxHeight: 70, marginTop: 8 }} />
          )}
        </div>
      )}

      <div style={{ borderTop: `1px solid ${LINE}`, paddingTop: 10, textAlign: "center", fontSize: 11, color: MUTED, lineHeight: 1.6 }}>
        <p style={{ margin: 0 }}>
          {BUSINESS.name} · {BUSINESS.ownerName} · ח.פ {BUSINESS.companyId}
        </p>
        <p style={{ margin: 0 }}>
          <span style={{ direction: "ltr", unicodeBidi: "isolate" }}>{BUSINESS.email}</span> · {BUSINESS.phone}
        </p>
      </div>
    </div>
  );
}
