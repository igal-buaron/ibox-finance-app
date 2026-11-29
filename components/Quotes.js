"use client";
import React, { useState, useRef, useEffect } from "react";
import { Plus, X, FileText, Check, Download, Loader2, Share2, Copy } from "lucide-react";
import {
  COLORS, shadowSm, shadowMd,
  genId, todayStr, fmtDate,
  BottomSheet, FieldLabel, inputStyle, ConfirmDelete,
} from "./shared";
import QuoteDocument, { fmtILS } from "./QuoteDocument";
import { buildQuotePdf, quotePdfFileName } from "../lib/quotePdf";
import { BUSINESS } from "../lib/business";

function ItemDetailsInput({ details, onAdd, onRemove }) {
  const [draft, setDraft] = useState("");

  const submit = () => {
    const val = draft.trim();
    if (!val) return;
    onAdd(val);
    setDraft("");
  };

  return (
    <div className="mt-2">
      <div className="flex items-center gap-2 mb-1.5">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              submit();
            }
          }}
          placeholder="פרט על השירות (לדוגמה: איש תפעול צמוד)"
          className="flex-1 rounded-lg px-2.5 py-1.5 text-xs outline-none"
          style={inputStyle}
        />
        <button
          type="button"
          onClick={submit}
          className="p-1.5 rounded-lg shrink-0"
          style={{ backgroundColor: COLORS.goldTint, color: COLORS.goldSoft }}
        >
          <Plus size={13} />
        </button>
      </div>
      {details.length > 0 && (
        <ul className="space-y-1">
          {details.map((d, idx) => (
            <li
              key={idx}
              className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg"
              style={{ backgroundColor: COLORS.surface, border: `1px solid ${COLORS.border}` }}
            >
              <span>{d}</span>
              <button type="button" onClick={() => onRemove(idx)} style={{ color: COLORS.textMuted }}>
                <X size={12} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function AddQuoteModal({ onClose, onSave, catalog, onSaveCatalogItem, onDeleteCatalogItem }) {
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [eventType, setEventType] = useState("");
  const [date, setDate] = useState(todayStr());
  const [location, setLocation] = useState("");
  const [guestCount, setGuestCount] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [items, setItems] = useState([]);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");

  const addItem = () => {
    setItems((prev) => [...prev, { id: genId(), description: "", price: "", hoursFrom: "", hoursTo: "", details: [] }]);
  };
  const addFromCatalog = (catItem) => {
    setItems((prev) => [...prev, { id: genId(), description: catItem.name, price: "", hoursFrom: "", hoursTo: "", details: [...catItem.details] }]);
  };
  const updateItem = (id, patch) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };
  const removeItem = (id) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  };
  const addDetail = (id, text) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, details: [...it.details, text] } : it)));
  };
  const removeDetail = (id, idx) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, details: it.details.filter((_, i) => i !== idx) } : it)));
  };

  const handleSave = () => {
    if (!clientName.trim()) return setError("צריך למלא שם לקוח");
    const cleanItems = items
      .filter((it) => it.description.trim() && parseFloat(it.price) > 0)
      .map((it) => ({
        id: it.id,
        description: it.description.trim(),
        price: parseFloat(it.price),
        hoursFrom: it.hoursFrom || "",
        hoursTo: it.hoursTo || "",
        details: it.details,
      }));
    if (cleanItems.length === 0) return setError("צריך להוסיף לפחות שירות/אטרקציה אחד עם מחיר");

    // שמירה אוטומטית של אטרקציות לקטלוג, כדי שלא יצטרך להקליד שוב בפעם הבאה.
    // אטרקציה שכבר קיימת בקטלוג מתעדכנת אם הפירוט שלה השתנה
    cleanItems.forEach((it) => {
      if (it.details.length === 0) return;
      const existing = catalog.find((c) => c.name === it.description);
      if (!existing) {
        onSaveCatalogItem({ id: genId(), name: it.description, details: it.details });
      } else if (JSON.stringify(existing.details) !== JSON.stringify(it.details)) {
        onSaveCatalogItem({ ...existing, details: it.details });
      }
    });

    onSave({
      id: genId(),
      clientName: clientName.trim(),
      clientPhone: clientPhone.trim(),
      eventType: eventType.trim(),
      date,
      location: location.trim(),
      guestCount: guestCount ? parseInt(guestCount, 10) : null,
      startTime,
      endTime,
      items: cleanItems,
      notes: notes.trim(),
      status: "draft",
      createdAt: todayStr(),
    });
  };

  return (
    <BottomSheet title="הצעת מחיר חדשה" onClose={onClose}>
      <div className="mb-3">
        <FieldLabel>שם הלקוח</FieldLabel>
        <input
          type="text"
          autoFocus
          value={clientName}
          onChange={(e) => setClientName(e.target.value)}
          placeholder="למי מיועדת ההצעה?"
          className="w-full rounded-xl px-3 py-2.5 outline-none"
          style={inputStyle}
        />
      </div>

      <div className="mb-3">
        <FieldLabel>טלפון הלקוח</FieldLabel>
        <input
          type="tel"
          value={clientPhone}
          onChange={(e) => setClientPhone(e.target.value)}
          placeholder="050-1234567"
          className="w-full rounded-xl px-3 py-2.5 outline-none"
          style={inputStyle}
        />
      </div>

      <div className="mb-3">
        <FieldLabel>סוג האירוע</FieldLabel>
        <input
          type="text"
          value={eventType}
          onChange={(e) => setEventType(e.target.value)}
          placeholder="לדוגמה: חתונה, בר מצווה, יום הולדת"
          className="w-full rounded-xl px-3 py-2.5 outline-none"
          style={inputStyle}
        />
      </div>

      <div className="mb-3">
        <FieldLabel>תאריך האירוע</FieldLabel>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="w-full rounded-xl px-3 py-2.5 outline-none text-sm"
          style={inputStyle}
        />
      </div>

      <div className="mb-3">
        <FieldLabel>מיקום</FieldLabel>
        <input
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="איפה יתקיים האירוע?"
          className="w-full rounded-xl px-3 py-2.5 outline-none"
          style={inputStyle}
        />
      </div>

      <div className="mb-3">
        <FieldLabel>מספר אורחים משוער</FieldLabel>
        <input
          type="number"
          inputMode="numeric"
          value={guestCount}
          onChange={(e) => setGuestCount(e.target.value)}
          placeholder="לא חובה"
          className="w-full rounded-xl px-3 py-2.5 outline-none"
          style={inputStyle}
        />
      </div>

      <div className="mb-3">
        <FieldLabel>שעות האירוע</FieldLabel>
        <div className="flex items-center gap-2">
          <input
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="flex-1 rounded-xl px-3 py-2.5 outline-none text-sm"
            style={inputStyle}
          />
          <span className="text-sm" style={{ color: COLORS.textMuted }}>עד</span>
          <input
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className="flex-1 rounded-xl px-3 py-2.5 outline-none text-sm"
            style={inputStyle}
          />
        </div>
      </div>

      {catalog.length > 0 && (
        <div className="mb-3">
          <FieldLabel>מהקטלוג שלי (לחיצה מוסיפה לשורות, ה-X מוחק מהקטלוג)</FieldLabel>
          <div className="flex flex-wrap gap-2">
            {catalog.map((c) => (
              <span
                key={c.id}
                className="text-xs pl-1 pr-2.5 py-1.5 rounded-full flex items-center gap-1.5"
                style={{ backgroundColor: COLORS.goldTint, color: COLORS.goldSoft, border: `1px solid ${COLORS.gold}` }}
              >
                <button type="button" onClick={() => addFromCatalog(c)}>{c.name}</button>
                <button type="button" onClick={() => onDeleteCatalogItem(c.id)} className="p-0.5">
                  <X size={11} />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="mb-3">
        <div className="flex items-center justify-between mb-1.5">
          <FieldLabel>אילו שירותים / אטרקציות רוצה הלקוח, ובאיזה מחיר?</FieldLabel>
          <button
            type="button"
            onClick={addItem}
            className="text-xs font-medium px-2 py-1 rounded-lg flex items-center gap-1 shrink-0"
            style={{ color: COLORS.goldSoft, backgroundColor: COLORS.goldTint }}
          >
            <Plus size={13} /> הוסף מוצר
          </button>
        </div>
        {items.length === 0 ? (
          <p className="text-xs" style={{ color: COLORS.textMuted }}>אין עדיין מוצרים בהצעה</p>
        ) : (
          <div className="space-y-3">
            {items.map((it) => (
              <div key={it.id} className="p-2.5 rounded-xl" style={{ backgroundColor: COLORS.surfaceSoft, border: `1px solid ${COLORS.border}` }}>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={it.description}
                    onChange={(e) => updateItem(it.id, { description: e.target.value })}
                    placeholder="לדוגמה: עמדת צילום רטרו"
                    className="flex-1 rounded-lg px-2.5 py-1.5 outline-none text-sm"
                    style={{ backgroundColor: COLORS.surface, border: `1px solid ${COLORS.border}`, color: COLORS.textPrimary }}
                  />
                  <input
                    type="number"
                    inputMode="decimal"
                    value={it.price}
                    onChange={(e) => updateItem(it.id, { price: e.target.value })}
                    placeholder="מחיר"
                    className="w-20 rounded-lg px-2.5 py-1.5 outline-none text-sm font-semibold tabular-nums"
                    style={{ backgroundColor: COLORS.surface, border: `1px solid ${COLORS.border}`, color: COLORS.textPrimary }}
                  />
                  <button type="button" onClick={() => removeItem(it.id)} className="p-1 shrink-0" style={{ color: COLORS.textMuted }}>
                    <X size={15} />
                  </button>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-xs shrink-0" style={{ color: COLORS.textMuted }}>שעות פעילות:</span>
                  <input
                    type="time"
                    value={it.hoursFrom}
                    onChange={(e) => updateItem(it.id, { hoursFrom: e.target.value })}
                    className="flex-1 rounded-lg px-2 py-1.5 outline-none text-xs"
                    style={{ backgroundColor: COLORS.surface, border: `1px solid ${COLORS.border}`, color: COLORS.textPrimary }}
                  />
                  <span className="text-xs" style={{ color: COLORS.textMuted }}>עד</span>
                  <input
                    type="time"
                    value={it.hoursTo}
                    onChange={(e) => updateItem(it.id, { hoursTo: e.target.value })}
                    className="flex-1 rounded-lg px-2 py-1.5 outline-none text-xs"
                    style={{ backgroundColor: COLORS.surface, border: `1px solid ${COLORS.border}`, color: COLORS.textPrimary }}
                  />
                </div>
                <ItemDetailsInput
                  details={it.details}
                  onAdd={(text) => addDetail(it.id, text)}
                  onRemove={(idx) => removeDetail(it.id, idx)}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mb-4">
        <FieldLabel>הערות / דרישות מיוחדות</FieldLabel>
        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="יתווסף לתנאים הכלליים בהצעה"
          className="w-full rounded-xl px-3 py-2.5 outline-none"
          style={inputStyle}
        />
      </div>

      {error && <p className="text-sm mb-3" style={{ color: COLORS.expense }}>{error}</p>}

      <button
        onClick={handleSave}
        className="w-full py-3.5 rounded-xl font-semibold"
        style={{ backgroundColor: COLORS.gold, color: "#fff", boxShadow: shadowMd }}
      >
        צור הצעת מחיר
      </button>
    </BottomSheet>
  );
}

function toWhatsAppDigits(phone) {
  const digits = (phone || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) return "972" + digits.slice(1);
  if (digits.startsWith("972")) return digits;
  return digits;
}

function QuotePreview({ quote, onClose, onAccept, onDelete }) {
  const printRef = useRef(null);
  const [downloading, setDownloading] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [copied, setCopied] = useState(false);
  const accepted = quote.status === "accepted";
  const shareUrl = typeof window !== "undefined" ? `${window.location.origin}/quote/${quote.id}` : "";
  const waDigits = toWhatsAppDigits(quote.clientPhone);
  const waMessage = `שלום ${quote.clientName}, מצורפת הצעת המחיר ${BUSINESS.fromName}: ${shareUrl}`;

  const pdfFileName = quotePdfFileName(quote);
  const buildPdf = () => buildQuotePdf(printRef.current);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      (await buildPdf()).save(pdfFileName);
    } catch (e) {
      alert("יצירת ה-PDF נכשלה, נסה שוב");
    } finally {
      setDownloading(false);
    }
  };

  // שולח את קובץ ה-PDF עצמו דרך חלון השיתוף של הטלפון (וואטסאפ וכו'), עם הקישור לחתימה בהודעה
  const canShareFiles =
    typeof navigator !== "undefined" &&
    navigator.canShare &&
    navigator.canShare({ files: [new File([""], "x.pdf", { type: "application/pdf" })] });

  // באייפון חייבים לפתוח את חלון השיתוף מיד אחרי הלחיצה, לכן מכינים את הקובץ מראש
  const [pdfFile, setPdfFile] = useState(null);
  useEffect(() => {
    if (!canShareFiles) return;
    let cancelled = false;
    buildPdf()
      .then((pdf) => {
        if (!cancelled) setPdfFile(new File([pdf.output("blob")], pdfFileName, { type: "application/pdf" }));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quote]);

  const handleSharePdf = async () => {
    if (!pdfFile) return;
    setSharing(true);
    try {
      const file = pdfFile;
      await navigator.share({
        files: [file],
        text: `שלום ${quote.clientName}, מצורפת הצעת המחיר ${BUSINESS.fromName}.\nלאישור וחתימה על ההצעה: ${shareUrl}`,
      });
    } catch (e) {
      if (e?.name !== "AbortError") alert("השיתוף נכשל, אפשר להוריד את ה-PDF ולשלוח ידנית");
    } finally {
      setSharing(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      alert("ההעתקה נכשלה, אפשר להעתיק ידנית: " + shareUrl);
    }
  };

  return (
    <BottomSheet title="הצעת מחיר" onClose={onClose}>
      <QuoteDocument quote={quote} />
      <div aria-hidden="true" style={{ position: "fixed", top: 0, left: -10000, pointerEvents: "none" }}>
        <QuoteDocument quote={quote} innerRef={printRef} width={794} />
      </div>

      {canShareFiles && (
        <div className="flex gap-2 mt-4 mb-2">
          <button
            onClick={handleSharePdf}
            disabled={sharing || !pdfFile}
            className="flex-1 py-3 rounded-xl font-semibold flex items-center justify-center gap-1.5 text-white"
            style={{ backgroundColor: "#25D366" }}
          >
            {sharing || !pdfFile ? <Loader2 size={16} className="animate-spin" /> : <Share2 size={16} />}
            {pdfFile ? "שליחת ההצעה ללקוח כ-PDF" : "מכין את קובץ ה-PDF..."}
          </button>
        </div>
      )}

      <div className="rounded-xl p-2.5 mt-4 mb-3 flex items-center gap-2" style={{ backgroundColor: COLORS.surfaceSoft, border: `1px solid ${COLORS.border}` }}>
        <span className="flex-1 text-xs truncate" style={{ color: COLORS.textMuted, direction: "ltr", textAlign: "right" }}>{shareUrl}</span>
        <button onClick={handleCopyLink} className="text-xs font-medium px-2 py-1.5 rounded-lg flex items-center gap-1 shrink-0" style={{ backgroundColor: COLORS.surface, color: COLORS.textPrimary, border: `1px solid ${COLORS.border}` }}>
          <Copy size={13} /> {copied ? "הועתק!" : "העתק"}
        </button>
      </div>

      <div className="flex gap-2 mb-2">
        {waDigits ? (
          <a
            href={`https://wa.me/${waDigits}?text=${encodeURIComponent(waMessage)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 py-3 rounded-xl font-semibold flex items-center justify-center gap-1.5"
            style={canShareFiles ? { backgroundColor: COLORS.surfaceSoft, color: COLORS.textPrimary, border: `1px solid ${COLORS.border}` } : { backgroundColor: "#25D366", color: "#fff" }}
          >
            <Share2 size={16} /> {canShareFiles ? "שליחת קישור בלבד בוואטסאפ" : "שליחת קישור בוואטסאפ ללקוח"}
          </a>
        ) : (
          <button
            onClick={handleCopyLink}
            className="flex-1 py-3 rounded-xl font-semibold flex items-center justify-center gap-1.5 text-white"
            style={{ backgroundColor: "#25D366" }}
          >
            <Share2 size={16} /> העתק קישור לשליחה בוואטסאפ
          </button>
        )}
      </div>

      <div className="flex gap-2 mb-2">
        <button
          onClick={handleDownload}
          disabled={downloading}
          className="flex-1 py-3 rounded-xl font-semibold flex items-center justify-center gap-1.5"
          style={{ backgroundColor: COLORS.surfaceSoft, color: COLORS.textPrimary, border: `1px solid ${COLORS.border}` }}
        >
          {downloading ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
          הורדה כ-PDF
        </button>
      </div>

      <div className="flex gap-2">
        {!accepted && (
          <button
            onClick={() => {
              onAccept(quote);
              onClose();
            }}
            className="flex-1 py-3 rounded-xl font-semibold text-white flex items-center justify-center gap-1.5"
            style={{ backgroundColor: COLORS.income, boxShadow: shadowMd }}
          >
            <Check size={16} /> הלקוח אישר - צור אירוע
          </button>
        )}
        <ConfirmDelete
          onConfirm={() => {
            onDelete(quote.id);
            onClose();
          }}
        />
      </div>
    </BottomSheet>
  );
}

function QuoteRow({ quote, onClick }) {
  const total = quote.items.reduce((s, it) => s + it.price, 0);
  const accepted = quote.status === "accepted";
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 p-3 rounded-2xl text-right"
      style={{ backgroundColor: COLORS.surface, boxShadow: shadowSm }}
    >
      <div
        className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
        style={{ backgroundColor: accepted ? COLORS.incomeTint : COLORS.goldTint }}
      >
        {accepted ? <Check size={16} style={{ color: COLORS.income }} /> : <FileText size={16} style={{ color: COLORS.gold }} />}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{quote.clientName}</p>
        <p className="text-xs truncate" style={{ color: COLORS.textMuted }}>
          {fmtDate(quote.date)}{quote.eventType ? ` · ${quote.eventType}` : ""}{quote.source === "website" ? " · מהאתר" : ""}{!accepted && quote.signature ? " · נחתמה" : ""}{accepted ? " · אושרה" : ""}
        </p>
      </div>
      <p className="font-semibold tabular-nums shrink-0 text-sm" style={{ color: COLORS.goldSoft }}>
        {fmtILS(total)}
      </p>
    </button>
  );
}

export default function Quotes({ quotes, onAddQuote, onDeleteQuote, onAcceptQuote, catalog, onSaveCatalogItem, onDeleteCatalogItem }) {
  const [showAdd, setShowAdd] = useState(false);
  const [selectedQuote, setSelectedQuote] = useState(null);

  const sortedQuotes = [...quotes].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

  return (
    <div className="space-y-4">
      <button
        onClick={() => setShowAdd(true)}
        className="w-full flex items-center justify-center gap-1.5 py-3 rounded-xl font-semibold text-sm"
        style={{ backgroundColor: COLORS.goldTint, color: COLORS.goldSoft, boxShadow: shadowSm }}
      >
        <Plus size={16} /> הצעת מחיר חדשה
      </button>

      <div>
        <p className="text-sm font-semibold mb-2">כל ההצעות</p>
        {sortedQuotes.length === 0 ? (
          <div className="text-center py-8 rounded-2xl" style={{ backgroundColor: COLORS.surface, color: COLORS.textMuted, boxShadow: shadowSm }}>
            <p className="text-sm">אין עדיין הצעות מחיר. תלחץ למעלה כדי ליצור אחת 👆</p>
          </div>
        ) : (
          <div className="space-y-2">
            {sortedQuotes.map((q) => (
              <QuoteRow key={q.id} quote={q} onClick={() => setSelectedQuote(q)} />
            ))}
          </div>
        )}
      </div>

      {showAdd && (
        <AddQuoteModal
          onClose={() => setShowAdd(false)}
          onSave={(quote) => {
            onAddQuote(quote);
            setShowAdd(false);
          }}
          catalog={catalog}
          onSaveCatalogItem={onSaveCatalogItem}
          onDeleteCatalogItem={onDeleteCatalogItem}
        />
      )}

      {selectedQuote && (
        <QuotePreview
          quote={selectedQuote}
          onClose={() => setSelectedQuote(null)}
          onAccept={onAcceptQuote}
          onDelete={onDeleteQuote}
        />
      )}
    </div>
  );
}
