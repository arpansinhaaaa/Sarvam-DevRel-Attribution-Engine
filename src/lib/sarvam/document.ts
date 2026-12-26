import { sarvamDocumentParse } from "./client";
import { runSarvamChat } from "./chat";
import { parseCsv, type ParsedCsv } from "@/lib/csv";

export { parseCsv };
export type { ParsedCsv };

export class DocumentError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "DocumentError";
    this.status = status;
  }
}

export const MAX_DOCUMENT_BYTES = 20 * 1024 * 1024;

export type UploadKind =
  | "csv"
  | "image"
  | "pdf"
  | "text"
  | "google_form_link"
  | "unsupported";

export function detectUploadKind(
  filename: string,
  mimeType: string,
): UploadKind {
  const name = filename.toLowerCase();
  const mime = mimeType.toLowerCase();
  if (name.endsWith(".csv") || mime === "text/csv") return "csv";
  if (
    name.endsWith(".png") ||
    name.endsWith(".jpg") ||
    name.endsWith(".jpeg") ||
    name.endsWith(".webp") ||
    name.endsWith(".gif") ||
    mime.startsWith("image/")
  ) {
    return "image";
  }
  if (name.endsWith(".pdf") || mime === "application/pdf") return "pdf";
  if (
    name.endsWith(".txt") ||
    name.endsWith(".md") ||
    name.endsWith(".json") ||
    mime.startsWith("text/")
  ) {
    return "text";
  }
  return "unsupported";
}

export function isGoogleFormLink(value: string): boolean {
  return /^https?:\/\/(docs\.google\.com\/forms|forms\.gle)\//i.test(
    value.trim(),
  );
}

export function isGoogleFormCsv(headers: string[]): boolean {
  const normalized = headers.map((header) => header.toLowerCase());
  return (
    normalized.some((header) => header === "timestamp") &&
    normalized.some(
      (header) =>
        header.includes("email") ||
        header.includes("name") ||
        header.includes("response"),
    )
  );
}

export type CsvSummary = {
  headers: string[];
  rowCount: number;
  truncated: boolean;
  sampleRows: string[][];
  columnHints: Array<{ header: string; filled: number; sample: string }>;
  looksLikeGoogleForm: boolean;
};

export function summarizeCsv(parsed: ParsedCsv): CsvSummary {
  const sampleRows = parsed.rows.slice(0, 5);
  const columnHints = parsed.headers.map((header, index) => {
    const values = parsed.rows
      .map((row) => row[index] ?? "")
      .filter((value) => value !== "");
    return {
      header,
      filled: values.length,
      sample: values.slice(0, 3).join(", "),
    };
  });
  return {
    headers: parsed.headers,
    rowCount: parsed.rowCount,
    truncated: parsed.truncated,
    sampleRows,
    columnHints,
    looksLikeGoogleForm: isGoogleFormCsv(parsed.headers),
  };
}

export function csvSummaryToText(summary: CsvSummary): string {
  const lines: string[] = [];
  lines.push(`Rows: ${summary.rowCount}${summary.truncated ? " (truncated)" : ""}`);
  lines.push(`Columns: ${summary.headers.join(", ") || "(none)"}`);
  if (summary.looksLikeGoogleForm) {
    lines.push("This looks like a Google Forms response export.");
  }
  lines.push("Column hints:");
  for (const hint of summary.columnHints) {
    lines.push(
      `- ${hint.header}: ${hint.filled} filled${hint.sample ? `, e.g. ${hint.sample}` : ""}`,
    );
  }
  if (summary.sampleRows.length > 0) {
    lines.push("Sample rows:");
    for (const row of summary.sampleRows) {
      lines.push(`- ${row.join(" | ")}`);
    }
  }
  return lines.join("\n");
}

export type DocumentParseResult = {
  filename: string;
  kind: UploadKind;
  text: string;
  summary: string;
  model: string;
  jobId: string | null;
  liveModelCall: boolean;
  usedFallback: boolean;
};

/**
 * Parses an uploaded document with Document AI (Sarvam Vision) and, when a
 * chat model is available, adds a short summary. CSV and plain text are
 * read directly so they work even without the Document AI endpoint.
 */
export async function parseUploadedDocument(input: {
  file: Blob;
  filename: string;
  mimeType: string;
  language?: string;
  summarize?: boolean;
  primaryModel?: string;
  fallbackModel?: string;
}): Promise<DocumentParseResult> {
  if (input.file.size > MAX_DOCUMENT_BYTES) {
    throw new DocumentError(
      "The file is too large. Keep it under 20 MB.",
      413,
    );
  }
  const kind = detectUploadKind(input.filename, input.mimeType);
  if (kind === "unsupported") {
    throw new DocumentError(
      "Upload a CSV, image, PDF, or plain text file.",
      415,
    );
  }

  let text = "";
  let model = "local-parser";
  let jobId: string | null = null;

  if (kind === "csv" || kind === "text") {
    text = await input.file.text();
  } else {
    const parsed = await sarvamDocumentParse({
      file: input.file,
      filename: input.filename,
      language: input.language ?? "en-IN",
      outputFormat: "md",
      model: process.env.SARVAM_DOCUMENT_MODEL ?? "sarvam-vision-v1",
    });
    text = parsed.text;
    model = parsed.model;
    jobId = parsed.jobId;
  }

  let summary = "";
  let liveModelCall = false;
  let usedFallback = false;
  if (input.summarize !== false && text.trim()) {
    const chat = await runSarvamChat({
      messages: [
        {
          role: "system",
          content:
            "You summarise uploaded documents for a DevRel team. Use only the supplied text. Never invent numbers or names. Keep the summary under 120 words and list any tables or columns you found.",
        },
        {
          role: "user",
          content: `File: ${input.filename}\n\n${text.slice(0, 12_000)}`,
        },
      ],
      task: "copilot",
      primaryModel: input.primaryModel,
      fallbackModel: input.fallbackModel,
      maxTokens: 300,
    });
    if (chat.liveModelCall) {
      summary = chat.content;
      liveModelCall = true;
      usedFallback = chat.usedFallback;
    }
  }

  return {
    filename: input.filename,
    kind,
    text,
    summary,
    model,
    jobId,
    liveModelCall,
    usedFallback,
  };
}
