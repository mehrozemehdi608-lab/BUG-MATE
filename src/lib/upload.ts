import { detectLanguage } from "./engine/languages.ts";
import { defaultLimits } from "./engine/security.ts";
export const MAX_SOURCE_BYTES = defaultLimits.fileBytes;
export function validateSourceFile(name: string, size: number): string | null {
  const zip = /\.zip$/i.test(name);
  if (!zip && !detectLanguage(name))
    return "Choose a Python, C++, Java, JavaScript, or TypeScript source file, or ZIP.";
  if (size > (zip ? defaultLimits.uploadBytes : MAX_SOURCE_BYTES))
    return "File exceeds the configured size limit.";
  if (size === 0) return "This file is empty.";
  return null;
}
