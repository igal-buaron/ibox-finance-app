import { BUSINESS } from "./business";

// יוצר קובץ PDF בגודל A4 מהצעת מחיר שמוצגת בדף (רק בדפדפן)
export async function buildQuotePdf(element) {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import("html2canvas"), import("jspdf")]);
  const canvas = await html2canvas(element, { scale: 2, backgroundColor: "#ffffff" });
  const pdf = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const imgH = (canvas.height * pageW) / canvas.width;
  const imgData = canvas.toDataURL("image/jpeg", 0.92);
  for (let y = 0; y < imgH; y += pageH) {
    if (y > 0) pdf.addPage();
    pdf.addImage(imgData, "JPEG", 0, -y, pageW, imgH);
  }
  return pdf;
}

export const quotePdfFileName = (quote) => `הצעת מחיר - ${quote.clientName} - ${BUSINESS.fileTag}.pdf`;
