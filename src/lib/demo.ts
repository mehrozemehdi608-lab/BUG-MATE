import type { Investigation } from "@/types/investigation";
export const demoInvestigations: Investigation[] = [
  {
    id: "sample-python",
    title: "An empty list breaks the average",
    language: "python",
    error: "ZeroDivisionError: division by zero",
    rootCause:
      "The function divides by the list length without checking whether the list is empty. Define the empty-input contract before computing the average.",
    files: ["statistics.py"],
    patch: {
      file: "statistics.py",
      original:
        "def average(values):\n    return sum(values) / len(values)\n\nprint(average([]))",
      corrected:
        'def average(values):\n    if not values:\n        raise ValueError("Expected at least one value")\n    return sum(values) / len(values)',
      explanation: "Reject empty input explicitly with a meaningful error.",
    },
    verification: {
      status: "Not Tested",
      details:
        "Illustrative patch only. No static checks or tests have been run on this sample.",
    },
    createdAt: "2026-11-10",
    demo: true,
  },
  {
    id: "sample-typescript",
    title: "A missing user reaches the renderer",
    language: "typescript",
    error: "Cannot read properties of undefined (reading 'name')",
    rootCause:
      "The lookup can return undefined, but the caller assumes that a user always exists.",
    files: ["users.ts"],
    patch: {
      file: "users.ts",
      original: "const user = users.find(u => u.id === id);\nreturn user.name;",
      corrected:
        'const user = users.find(u => u.id === id);\nif (!user) throw new Error("User not found");\nreturn user.name;',
      explanation: "Handle the missing-user branch explicitly.",
    },
    verification: {
      status: "Not Tested",
      details:
        "Sample only. The suggested change has not been executed or verified.",
    },
    createdAt: "2026-11-09",
    demo: true,
  },
];
