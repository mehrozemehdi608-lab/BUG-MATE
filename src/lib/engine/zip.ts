import { crc32 } from "node:zlib";
import yauzl from "yauzl";
import { detectLanguage } from "./languages.ts";
import { validateFiles, type SourceFile } from "./input.ts";
import {
  AppError,
  blockedPath,
  getLimits,
  isConfig,
  safePath,
  type UploadLimits,
} from "./security.ts";
export interface ProjectUpload {
  files: SourceFile[];
  warnings: string[];
}
export async function inspectZip(
  buffer: Buffer,
  limits: UploadLimits = getLimits(),
): Promise<ProjectUpload> {
  if (buffer.length > limits.uploadBytes)
    throw new AppError(
      "UPLOAD_SIZE",
      "ZIP exceeds the compressed upload limit.",
      413,
    );
  return new Promise((resolve, reject) => {
    yauzl.fromBuffer(
      buffer,
      {
        lazyEntries: true,
        autoClose: true,
        validateEntrySizes: true,
        strictFileNames: true,
      },
      (err, zip) => {
        if (err || !zip) {
          reject(
            new AppError("INVALID_ZIP", "Invalid or unsupported ZIP archive."),
          );
          return;
        }
        let count = 0,
          total = 0;
        let done = false;
        const seen = new Set<string>();
        const files: { path: string; content: string }[] = [];
        const warnings: string[] = [];
        const timer = setTimeout(
          () => fail(new AppError("ZIP_TIMEOUT", "ZIP inspection timed out.")),
          5000,
        );
        function fail(error: Error) {
          if (done) return;
          done = true;
          clearTimeout(timer);
          zip.close();
          reject(
            error instanceof AppError
              ? error
              : new AppError(
                  "INVALID_ZIP",
                  "ZIP could not be safely inspected.",
                ),
          );
        }
        zip.on("error", fail);
        zip.on("entry", (entry) => {
          if (done) return;
          try {
            count++;
            const directory = entry.fileName.endsWith("/");
            const path = directory
              ? entry.fileName.slice(0, -1)
              : entry.fileName;
            const mode = (entry.externalFileAttributes >>> 16) & 0xf000;
            if (count > limits.maxEntries || zip.entryCount > limits.maxEntries)
              throw new AppError("ZIP_COUNT", "ZIP contains too many entries.");
            if (
              !safePath(path) ||
              mode === 0xa000 ||
              ![0, 0x8000, 0x4000].includes(mode) ||
              (entry.generalPurposeBitFlag & 1) !== 0 ||
              ![0, 8].includes(entry.compressionMethod)
            )
              throw new AppError(
                "UNSAFE_ZIP",
                "ZIP contains an unsafe path, link, encrypted, or special entry.",
              );
            if (seen.has(path.toLowerCase()))
              throw new AppError("DUPLICATE_PATH", "ZIP has duplicate paths.");
            seen.add(path.toLowerCase());
            total += entry.uncompressedSize;
            if (
              entry.uncompressedSize > limits.fileBytes ||
              total > limits.totalBytes ||
              entry.uncompressedSize / Math.max(entry.compressedSize, 1) >
                limits.maxRatio
            )
              throw new AppError(
                "ZIP_BOMB",
                "ZIP exceeds extracted-size or compression-ratio limits.",
                413,
              );
            if (directory) {
              zip.readEntry();
              return;
            }
            if (
              blockedPath(path) ||
              (!detectLanguage(path) && !isConfig(path))
            ) {
              warnings.push(`Excluded file: ${path}`);
              zip.readEntry();
              return;
            }
            if (files.length >= limits.maxFiles)
              throw new AppError(
                "FILE_COUNT",
                "ZIP contains too many source files.",
              );
            zip.openReadStream(entry, (streamError, stream) => {
              if (streamError || !stream) {
                fail(new AppError("INVALID_ZIP", "Could not read ZIP entry."));
                return;
              }
              const chunks: Buffer[] = [];
              let bytes = 0;
              stream.on("data", (chunk: Buffer) => {
                bytes += chunk.length;
                if (bytes > limits.fileBytes) {
                  stream.destroy();
                  fail(
                    new AppError(
                      "ZIP_BOMB",
                      "ZIP entry exceeds size limit.",
                      413,
                    ),
                  );
                  return;
                }
                chunks.push(chunk);
              });
              stream.on("error", fail);
              stream.on("end", () => {
                if (done) return;
                const expanded = Buffer.concat(chunks);
                if (crc32(expanded) !== entry.crc32) {
                  fail(
                    new AppError(
                      "INVALID_ZIP",
                      "ZIP entry checksum did not match.",
                    ),
                  );
                  return;
                }
                let content: string;
                try {
                  content = new TextDecoder("utf-8", { fatal: true }).decode(
                    Buffer.concat(chunks),
                  );
                } catch {
                  warnings.push(`Excluded non-UTF-8 file: ${path}`);
                  zip.readEntry();
                  return;
                }
                if (/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(content)) {
                  warnings.push(`Excluded binary file: ${path}`);
                  zip.readEntry();
                  return;
                }
                files.push({ path, content });
                zip.readEntry();
              });
            });
          } catch (error) {
            fail(error as Error);
          }
        });
        zip.on("end", () => {
          if (done) return;
          try {
            const validated = validateFiles(files, limits);
            done = true;
            clearTimeout(timer);
            resolve({ files: validated, warnings });
          } catch (error) {
            fail(error as Error);
          }
        });
        zip.readEntry();
      },
    );
  });
}
