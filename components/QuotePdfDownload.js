"use client";
import { useRef, useState } from "react";
import QuoteDocument from "./QuoteDocument";
import { buildQuotePdf, quotePdfFileName } from "../lib/quotePdf";

// כפתור הורדת ההצעה כ-PDF בעמוד שהלקוח מקבל
export default function QuotePdfDownload({ quote }) {
  const printRef = useRef(null);
  const [busy, setBusy] = useState(false);

  const download = async () => {
    setBusy(true);
    try {
      (await buildQuotePdf(printRef.current)).save(quotePdfFileName(quote));
    } catch {
      alert("ההורדה נכשלה, נסה שוב");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        onClick={download}
        disabled={busy}
        style={{
          width: "100%",
          padding: "12px 0",
          borderRadius: 12,
          border: "none",
          backgroundColor: "#111111",
          color: "#fff",
          fontWeight: 700,
          fontSize: 15,
          fontFamily: "inherit",
          opacity: busy ? 0.7 : 1,
        }}
      >
        {busy ? "מכין את הקובץ..." : "הורדת ההצעה כ-PDF"}
      </button>
      <div aria-hidden="true" style={{ position: "fixed", top: 0, left: -10000, pointerEvents: "none" }}>
        <QuoteDocument quote={quote} innerRef={printRef} width={794} />
      </div>
    </>
  );
}
