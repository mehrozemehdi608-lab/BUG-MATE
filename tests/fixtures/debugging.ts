import type { ProgrammingLanguage } from "../../src/types/investigation.ts";
export const debuggingFixtures: {
  language: ProgrammingLanguage;
  path: string;
  original: string;
  oldText: string;
  newText: string;
  error: string;
}[] = [
  {
    language: "python",
    path: "average.py",
    original: "def average(values):\n    return sum(values) / len(values)\n",
    oldText: "    return sum(values) / len(values)",
    newText:
      '    if not values:\n        raise ValueError("empty input")\n    return sum(values) / len(values)',
    error: "ZeroDivisionError: division by zero",
  },
  {
    language: "cpp",
    path: "main.cpp",
    original:
      "#include <vector>\nint main() { std::vector<int> v; return v[0]; }\n",
    oldText: "return v[0];",
    newText: "return v.empty() ? 0 : v[0];",
    error: "Segmentation fault",
  },
  {
    language: "java",
    path: "Main.java",
    original:
      "public class Main { public static int length(String s) { return s.length(); } }\n",
    oldText: "return s.length();",
    newText: "return s == null ? 0 : s.length();",
    error: "java.lang.NullPointerException",
  },
  {
    language: "javascript",
    path: "user.mjs",
    original: "export function name(user) { return user.name; }\n",
    oldText: "return user.name;",
    newText: 'return user?.name ?? "Unknown";',
    error: "TypeError: Cannot read properties of undefined",
  },
  {
    language: "typescript",
    path: "user.ts",
    original:
      "export function name(user: {name: string} | undefined) { return user.name; }\n",
    oldText: "return user.name;",
    newText: 'return user?.name ?? "Unknown";',
    error: "TS18048: user is possibly undefined",
  },
];
export function mockAIReport(f = debuggingFixtures[4]) {
  return {
    errorSummary: f.error,
    suspectedRootCause: "The input has an unhandled edge case.",
    explanation:
      "TEST MOCK ONLY: this report is used to exercise the validation pipeline, not to demonstrate real AI quality.",
    relatedFiles: [{ path: f.path, lines: [1] }],
    changes: [
      {
        path: f.path,
        oldText: f.oldText,
        newText: f.newText,
        explanation: "TEST MOCK ONLY: explicitly handle the edge case.",
      },
    ],
    warnings: ["Test fixture only."],
    limitations: ["Runtime behavior has not been verified."],
  };
}
