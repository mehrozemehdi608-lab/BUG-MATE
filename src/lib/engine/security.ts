export class AppError extends Error {
  code: string;
  status: number;
  constructor(code: string, message: string, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}
export const defaultLimits = {
  uploadBytes: 1024 * 1024,
  fileBytes: 256 * 1024,
  totalBytes: 1024 * 1024,
  maxFiles: 60,
  maxEntries: 100,
  maxRatio: 100,
  requestBytes: 2 * 1024 * 1024,
  errorChars: 20000,
};
export type UploadLimits = typeof defaultLimits;
export function getLimits(
  env: Record<string, string | undefined> = process.env,
): UploadLimits {
  const positive = (name: string, max: number) => {
    const n = Number(env[name]);
    return Number.isInteger(n) && n > 0 ? Math.min(n, max) : max;
  };
  return {
    ...defaultLimits,
    uploadBytes: positive("BUG_MATE_UPLOAD_BYTES", defaultLimits.uploadBytes),
    fileBytes: positive("BUG_MATE_FILE_BYTES", defaultLimits.fileBytes),
    totalBytes: positive("BUG_MATE_TOTAL_BYTES", defaultLimits.totalBytes),
    maxFiles: positive("BUG_MATE_MAX_FILES", defaultLimits.maxFiles),
    maxEntries: positive("BUG_MATE_MAX_ENTRIES", defaultLimits.maxEntries),
  };
}
export function safePath(path: string): boolean {
  return (
    path.length > 0 &&
    path.length <= 180 &&
    !/[^a-zA-Z0-9_./-]/.test(path) &&
    !path.startsWith("/") &&
    !path.includes("\\") &&
    path
      .split("/")
      .every(
        (p) =>
          p !== "" &&
          p !== "." &&
          p !== ".." &&
          !p.endsWith(".") &&
          !/^(con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\.|$)/i.test(p),
      )
  );
}
export function utf8Bytes(value: string): number {
  return new TextEncoder().encode(value).length;
}
export function isBinary(value: string): boolean {
  return /[\x00-\x08\x0b\x0c\x0e-\x1f\ufffd]/.test(value);
}
const configs = new Set([
  "package.json",
  "tsconfig.json",
  "pyproject.toml",
  "requirements.txt",
  "CMakeLists.txt",
  "pom.xml",
  "build.gradle",
]);
export function isConfig(path: string): boolean {
  return configs.has(path.split("/").pop() ?? "");
}
export function blockedPath(path: string): boolean {
  return (
    path
      .split("/")
      .some(
        (p) =>
          p.startsWith(".") ||
          ["node_modules", "vendor", "dist", "build", "__pycache__"].includes(
            p,
          ),
      ) || /\.(?:pem|key|p12|pfx|env|zip)$/i.test(path)
  );
}
export function redactSecrets(value: string): { text: string; count: number } {
  let count = 0;
  const mask = () => {
    count++;
    return "[REDACTED_SECRET]";
  };
  let text = value
    .replace(
      /-----BEGIN [^-\r\n]*PRIVATE KEY-----[\s\S]*?-----END [^-\r\n]*PRIVATE KEY-----/g,
      mask,
    )
    .replace(
      /\b(?:sk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{20,}|AKIA[A-Z0-9]{16}|AIza[A-Za-z0-9_-]{35})(?![A-Za-z0-9_-])/g,
      mask,
    );
  text = text.replace(
    /((?:api[_-]?key|secret|password|access[_-]?token|authorization)\s*["']?\s*[:=]\s*)(["'])([^"'\r\n]+)\2/gi,
    (_all, prefix: string, quote: string) =>
      `${prefix}${quote}${mask()}${quote}`,
  );
  text = text
    .replace(
      /((?:api[_-]?key|secret|password|access[_-]?token)\s*[:=]\s*)([^\s"'\r\n]+)/gi,
      (_all, prefix: string) => prefix + mask(),
    )
    .replace(/\bBearer\s+[A-Za-z0-9._~+/-]{12,}/gi, () => "Bearer " + mask())
    .replace(
      /(https?:\/\/)[^\s/:]+:[^\s/@]+@/gi,
      (_all, prefix: string) => prefix + mask() + "@",
    );
  return { text, count };
}
