import {
  checkAccess,
  createLimiter,
  errorResponse,
  jsonResponse,
  readBoundedBody,
} from "@/lib/engine/http";
import { AppError, getLimits } from "@/lib/engine/security";
import { inspectZip } from "@/lib/engine/zip";
import { validateFiles } from "@/lib/engine/input";
import { primaryLanguage } from "@/lib/engine/languages";
export const runtime = "nodejs";
export const maxDuration = 15;
const limit = createLimiter(30);
export async function POST(request: Request) {
  try {
    checkAccess(request);
    limit();
    const limits = getLimits();
    const type = request.headers.get("content-type") ?? "";
    if (!type.startsWith("multipart/form-data"))
      throw new AppError("CONTENT_TYPE", "Use a multipart file upload.", 415);
    const bytes = await readBoundedBody(request, limits.uploadBytes + 16384);
    let form: FormData;
    try {
      form = await new Response(bytes as BodyInit, {
        headers: { "Content-Type": type },
      }).formData();
    } catch {
      throw new AppError("INVALID_UPLOAD", "Malformed file upload.");
    }
    const entries = [...form.entries()];
    const file = form.get("file");
    if (!(file instanceof File) || entries.length !== 1)
      throw new AppError(
        "INVALID_UPLOAD",
        "Submit exactly one source file or ZIP.",
      );
    if (file.size > limits.uploadBytes)
      throw new AppError("UPLOAD_SIZE", "File exceeds the upload limit.", 413);
    const buffer = Buffer.from(await file.arrayBuffer());
    const result = /\.zip$/i.test(file.name)
      ? await inspectZip(buffer, limits)
      : {
          files: validateFiles(
            [
              {
                path: file.name,
                content: new TextDecoder("utf-8", { fatal: true }).decode(
                  buffer,
                ),
              },
            ],
            limits,
          ),
          warnings: [],
        };
    return jsonResponse({ ...result, language: primaryLanguage(result.files) });
  } catch (error) {
    if (error instanceof TypeError)
      return errorResponse(
        new AppError("BINARY_FILE", "Source file must be UTF-8 text."),
      );
    return errorResponse(error);
  }
}
