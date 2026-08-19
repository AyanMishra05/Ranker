import mammoth from "mammoth";

export interface TextExtractionResult {
  text: string;
  pageCount?: number;
}

export class TextExtractionError extends Error {}

export async function extractTextFromFile(
  buffer: Buffer,
  mimeType: string,
): Promise<TextExtractionResult> {
  if (mimeType === "application/pdf") {
    return extractFromPdf(buffer);
  }
  if (
    mimeType ===
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return extractFromDocx(buffer);
  }
  throw new TextExtractionError(`Unsupported file type: ${mimeType}`);
}

async function extractFromPdf(buffer: Buffer): Promise<TextExtractionResult> {
  const { PDFParse } = await import("pdf-parse");
  const parser = new PDFParse({ data: new Uint8Array(buffer) });
  try {
    const result = await parser.getText();
    const text = (result.text ?? "").trim();
    if (!text) {
      throw new TextExtractionError("PDF contains no extractable text (likely a scanned image).");
    }
    return { text, pageCount: result.pages.length };
  } catch (err) {
    if (err instanceof TextExtractionError) throw err;
    throw new TextExtractionError(
      `Failed to parse PDF: ${err instanceof Error ? err.message : "unknown error"}`,
    );
  } finally {
    await parser.destroy();
  }
}

async function extractFromDocx(buffer: Buffer): Promise<TextExtractionResult> {
  try {
    const result = await mammoth.extractRawText({ buffer });
    const text = result.value.trim();
    if (!text) {
      throw new TextExtractionError("DOCX contains no extractable text.");
    }
    return { text };
  } catch (err) {
    if (err instanceof TextExtractionError) throw err;
    throw new TextExtractionError(
      `Failed to parse DOCX: ${err instanceof Error ? err.message : "unknown error"}`,
    );
  }
}
