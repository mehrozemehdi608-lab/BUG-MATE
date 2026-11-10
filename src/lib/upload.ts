export const MAX_SOURCE_BYTES = 1024 * 1024;
export function validateSourceFile(name: string, size: number): string | null {
  if (/\.zip$/i.test(name))
    return "ZIP processing is planned for Phase 2. Upload an individual source file instead.";
  if (!/\.(py|cpp|cc|cxx|h|hpp|java|js|jsx|ts|tsx)$/i.test(name))
    return "Choose a Python, C++, Java, JavaScript, or TypeScript source file.";
  if (size > MAX_SOURCE_BYTES) return "Source files must be 1 MB or smaller.";
  if (size === 0) return "This file is empty.";
  return null;
}
