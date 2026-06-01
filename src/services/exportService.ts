import * as XLSX from "xlsx";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { toast } from "sonner";
import { Capacitor } from "@capacitor/core";
import { Filesystem, Directory } from "@capacitor/filesystem";

function createFileName(moduleName: string, ext: string): string {
  const now = new Date();
  const pad = (n: number) => n.toString().padStart(2, "0");
  const ts = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const cleanName = moduleName.replace(/\s+/g, "_");
  return `${cleanName}_${ts}.${ext}`;
}

function toCellValue(v: string | number | null | undefined): string | number {
  if (v == null || v === "") return "-";
  return v;
}

function getColumnLetter(col: number): string {
  let letter = "";
  while (col > 0) {
    const rem = (col - 1) % 26;
    letter = String.fromCharCode(65 + rem) + letter;
    col = Math.floor((col - 1) / 26);
  }
  return letter;
}

function buildExcelWorkbook(
  moduleName: string,
  headers: string[],
  rows: (string | number | null)[][]
): XLSX.WorkBook {
  const bannerTitle = moduleName.startsWith("Data ")
    ? `Tabel ${moduleName}`
    : `Tabel Data ${moduleName}`;

  const aoa: (string | number)[][] = [];
  aoa.push([bannerTitle]);
  aoa.push([]);
  aoa.push([]);
  aoa.push(["NO", ...headers]);

  rows.forEach((row, i) => {
    aoa.push([i + 1, ...row.map((v) => toCellValue(v))]);
  });

  const sheet = XLSX.utils.aoa_to_sheet(aoa);
  sheet["!cols"] = Array.from({ length: headers.length + 1 }).map((_, idx) => ({
    wch: idx === 0 ? 6 : 24,
  }));

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "Data");
  return workbook;
}

function buildExcelArrayBuffer(
  moduleName: string,
  headers: string[],
  rows: (string | number | null)[][]
): ArrayBuffer {
  const workbook = buildExcelWorkbook(moduleName, headers, rows);
  return XLSX.write(workbook, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
}

function buildPdfDocument(
  moduleName: string,
  headers: string[],
  rows: (string | number | null)[][]
): jsPDF {
  const doc = new jsPDF({ orientation: "landscape" });
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  const title = moduleName.startsWith("Data ")
    ? `Tabel ${moduleName}`
    : `Tabel Data ${moduleName}`;
  doc.text(title, 14, 15);

  const tableHeaders = ["NO", ...headers];
  const tableBody = rows.map((row, i) => [
    String(i + 1),
    ...row.map((v) => String(toCellValue(v))),
  ]);

  autoTable(doc, {
    startY: 22,
    head: [tableHeaders],
    body: tableBody,
    theme: "grid",
    headStyles: {
      fillColor: [20, 119, 170],
      textColor: 255,
      fontStyle: "bold",
    },
    alternateRowStyles: { fillColor: [245, 245, 245] },
  });

  return doc;
}

function buildPdfBlob(
  moduleName: string,
  headers: string[],
  rows: (string | number | null)[][]
): Blob {
  const doc = buildPdfDocument(moduleName, headers, rows);
  return doc.output("blob");
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = "";
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;

  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }

  return btoa(binary);
}

async function blobToBase64(blob: Blob): Promise<string> {
  const arrayBuffer = await blob.arrayBuffer();
  return arrayBufferToBase64(arrayBuffer);
}

function downloadBlobWeb(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function openExternalUrl(url: string): void {
  const opened = window.open(url, "_blank");
  if (!opened) {
    window.location.href = url;
  }
}

/**
 * Simpan Blob dari export backend (web: download, native: cache + share).
 */
export async function saveBackendExportBlob(
  blob: Blob,
  suggestedFilename: string,
  fallbackMime: string
): Promise<void> {
  const mime =
    blob.type && blob.type !== "application/octet-stream"
      ? blob.type
      : fallbackMime;

  let filename = suggestedFilename.trim() || "export";
  if (!/\.[a-z0-9]{2,8}$/i.test(filename)) {
    filename += fallbackMime.includes("pdf") ? ".pdf" : ".xlsx";
  }

  try {
    if (Capacitor.isNativePlatform()) {
      const externalUrl = (blob as Blob & { __nativeExternalUrl?: string })
        .__nativeExternalUrl;
      if (externalUrl) {
        openExternalUrl(externalUrl);
        toast.success("Membuka export di browser...");
        return;
      }
      const nativeBase64 = (blob as Blob & { __nativeBase64?: string }).__nativeBase64;
      const base64Data =
        typeof nativeBase64 === "string" && nativeBase64.length > 0
          ? nativeBase64
          : await blobToBase64(blob);
      await saveFileNative(filename, mime, base64Data);
      toast.success("File berhasil dibuat.");
      return;
    }
    downloadBlobWeb(blob, filename);
    toast.success("File berhasil didownload.");
  } catch (err) {
    throw err instanceof Error ? err : new Error("Gagal menyimpan file export");
  }
}

async function saveFileNative(
  filename: string,
  _mimeType: string,
  base64Data: string
): Promise<void> {
  // Hindari Share plugin untuk mencegah native crash di beberapa device Android.
  // Simpan dulu ke Documents, fallback ke Cache bila gagal.
  try {
    await Filesystem.writeFile({
      path: filename,
      data: base64Data,
      directory: Directory.Documents,
      recursive: true,
    });
    return;
  } catch {
    await Filesystem.writeFile({
      path: filename,
      data: base64Data,
      directory: Directory.Cache,
      recursive: true,
    });
  }
}

export async function exportToExcel(
  moduleName: string,
  headers: string[],
  rows: (string | number | null)[][]
): Promise<void> {
  try {
    const filename = createFileName(moduleName, "xlsx");

    if (Capacitor.isNativePlatform()) {
      const arrayBuffer = buildExcelArrayBuffer(moduleName, headers, rows);
      const base64Data = arrayBufferToBase64(arrayBuffer);
      await saveFileNative(
        filename,
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        base64Data
      );
      toast.success("File Excel berhasil dibuat.");
      return;
    }

    const workbook = buildExcelWorkbook(moduleName, headers, rows);
    XLSX.writeFile(workbook, filename);
    toast.success("File Excel berhasil didownload");
  } catch (err) {
    toast.error(err instanceof Error ? err.message : "Gagal export Excel");
    throw err;
  }
}

export async function exportToPdf(
  moduleName: string,
  headers: string[],
  rows: (string | number | null)[][]
): Promise<void> {
  try {
    const filename = createFileName(moduleName, "pdf");

    if (Capacitor.isNativePlatform()) {
      const blob = buildPdfBlob(moduleName, headers, rows);
      const base64Data = await blobToBase64(blob);
      await saveFileNative(filename, "application/pdf", base64Data);
      toast.success("File PDF berhasil dibuat.");
      return;
    }

    const doc = buildPdfDocument(moduleName, headers, rows);
    doc.save(filename);
    toast.success("File PDF berhasil didownload");
  } catch (err) {
    toast.error(err instanceof Error ? err.message : "Gagal export PDF");
    throw err;
  }
}
