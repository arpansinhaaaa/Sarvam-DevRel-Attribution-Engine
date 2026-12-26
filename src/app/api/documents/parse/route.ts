import { NextResponse } from "next/server";
import { getOrganisationAiSettings } from "@/db/services/ai-settings";
import { checkRateLimit } from "@/lib/rate-limit";
import { SarvamError } from "@/lib/sarvam/client";
import {
  DocumentError,
  MAX_DOCUMENT_BYTES,
  parseUploadedDocument,
} from "@/lib/sarvam/document";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

/**
 * Parses an uploaded CSV, image, PDF or text file. Images and PDFs go
 * through Document AI (Sarvam Vision); CSV and text are read locally.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
    );
  }

  const limit = await checkRateLimit(`documents:${user.id}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many document uploads. Wait a minute and try again." },
      { status: 429 },
    );
  }

  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > MAX_DOCUMENT_BYTES) {
    return NextResponse.json(
      { error: "The file is too large. Keep it under 20 MB." },
      { status: 413 },
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Send the file as multipart form data." },
      { status: 400 },
    );
  }

  const file = form.get("file");
  if (!(file instanceof Blob)) {
    return NextResponse.json(
      { error: "No file was attached." },
      { status: 400 },
    );
  }

  const organisationId =
    typeof form.get("organisationId") === "string" &&
    form.get("organisationId")
      ? String(form.get("organisationId"))
      : null;
  if (organisationId) {
    const access = await getOrganisationAccess(user.id, organisationId);
    if (!access) {
      return NextResponse.json(
        { error: "You do not have access to this organisation." },
        { status: 403 },
      );
    }
  }

  const filename =
    typeof form.get("filename") === "string" && form.get("filename")
      ? String(form.get("filename"))
      : "upload";
  const language =
    typeof form.get("language") === "string" && form.get("language")
      ? String(form.get("language"))
      : "en-IN";
  const summarize = form.get("summarize") !== "false";

  try {
    const aiSettings = organisationId
      ? await getOrganisationAiSettings(organisationId)
      : null;
    const result = await parseUploadedDocument({
      file,
      filename,
      mimeType: file.type,
      language,
      summarize,
      primaryModel: aiSettings?.primaryChatModel,
      fallbackModel: aiSettings?.fallbackChatModel,
    });
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof DocumentError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }
    if (error instanceof SarvamError) {
      const status = error.status === 0 ? 502 : error.status;
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: status >= 400 && status < 600 ? status : 502 },
      );
    }
    return NextResponse.json(
      { error: "Could not read the document right now." },
      { status: 502 },
    );
  }
}
