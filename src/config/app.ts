export const languages = [
  { id: "python", label: "Python", extension: ".py" },
  { id: "cpp", label: "C++", extension: ".cpp" },
  { id: "java", label: "Java", extension: ".java" },
  { id: "javascript", label: "JavaScript", extension: ".js" },
  { id: "typescript", label: "TypeScript", extension: ".ts" },
] as const;
export const verificationStatuses = [
  "Not Tested",
  "Static Check Passed",
  "Static Check Failed",
  "Test Verified",
  "Test Failed",
  "Verification Unavailable",
] as const;
