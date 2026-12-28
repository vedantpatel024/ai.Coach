import { extractText, getDocumentProxy } from "unpdf";

export const MAX_PDF_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_EXTRACTED_CHARS = 25000;

export class PdfValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PdfValidationError";
  }
}

export function validatePdfBuffer(
  bytes: Uint8Array,
  filename: string,
  mimeType: string
) {
  if (!filename.toLowerCase().endsWith(".pdf")) {
    throw new PdfValidationError("Only .pdf files are supported.");
  }

  if (mimeType && mimeType !== "application/pdf") {
    throw new PdfValidationError("Invalid MIME type. Please upload a PDF file.");
  }

  if (bytes.byteLength === 0) {
    throw new PdfValidationError("Uploaded PDF file is empty.");
  }

  if (bytes.byteLength > MAX_PDF_BYTES) {
    throw new PdfValidationError("PDF file must be 5 MB or smaller.");
  }

  // Check %PDF- magic bytes (0x25 0x50 0x44 0x46 0x2D)
  if (
    bytes.byteLength < 5 ||
    bytes[0] !== 0x25 ||
    bytes[1] !== 0x50 ||
    bytes[2] !== 0x44 ||
    bytes[3] !== 0x46 ||
    bytes[4] !== 0x2d
  ) {
    throw new PdfValidationError(
      "File does not have a valid PDF signature (%PDF-)."
    );
  }
}

export async function extractResumeTextFromPdf(
  bytes: Uint8Array
): Promise<{ text: string; totalPages: number }> {
  const pdf = await getDocumentProxy(bytes);
  try {
    const { text, totalPages } = await extractText(pdf, { mergePages: true });
    const cleaned = (typeof text === "string" ? text : "")
      .replace(/\0/g, "")
      .trim();

    if (cleaned.length < 40) {
      throw new PdfValidationError(
        "Could not extract readable text from this PDF. Scanned image-only PDFs are not supported."
      );
    }

    return {
      text: cleaned.slice(0, MAX_EXTRACTED_CHARS),
      totalPages: totalPages || 1,
    };
  } finally {
    await pdf.loadingTask.destroy();
  }
}
