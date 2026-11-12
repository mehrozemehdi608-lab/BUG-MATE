import type { ProgrammingLanguage } from "../../types/investigation.ts";
export interface LanguageDefinition {
  id: ProgrammingLanguage;
  name: string;
  extensions: string[];
  monaco: string;
  errorPatterns: RegExp[];
  configFiles: string[];
  staticCapabilities: string[];
  verificationTools: string[];
}
export const languageRegistry: LanguageDefinition[] = [
  {
    id: "python",
    name: "Python",
    extensions: ["py"],
    monaco: "python",
    errorPatterns: [/Traceback|IndentationError|ZeroDivisionError|NameError/i],
    configFiles: ["pyproject.toml", "requirements.txt", "setup.py"],
    staticCapabilities: [],
    verificationTools: ["Future isolated Python compiler / pytest"],
  },
  {
    id: "cpp",
    name: "C++",
    extensions: ["cpp", "cc", "cxx", "hpp", "h"],
    monaco: "cpp",
    errorPatterns: [/undefined reference|segmentation fault|std::/i],
    configFiles: ["CMakeLists.txt"],
    staticCapabilities: [],
    verificationTools: ["Future isolated clang++ / compiler tests"],
  },
  {
    id: "java",
    name: "Java",
    extensions: ["java"],
    monaco: "java",
    errorPatterns: [/java\.lang\.|cannot find symbol|Exception in thread/i],
    configFiles: ["pom.xml", "build.gradle"],
    staticCapabilities: [],
    verificationTools: ["Future isolated javac / JUnit"],
  },
  {
    id: "javascript",
    name: "JavaScript",
    extensions: ["js", "jsx", "mjs", "cjs"],
    monaco: "javascript",
    errorPatterns: [/TypeError|ReferenceError|SyntaxError/i],
    configFiles: ["package.json"],
    staticCapabilities: ["In-process syntax diagnostics only"],
    verificationTools: ["TypeScript parser (no execution)"],
  },
  {
    id: "typescript",
    name: "TypeScript",
    extensions: ["ts", "tsx"],
    monaco: "typescript",
    errorPatterns: [/TS\d{4}|not assignable to type/i],
    configFiles: ["tsconfig.json"],
    staticCapabilities: [
      "In-process syntax diagnostics only; no type or dependency checking",
    ],
    verificationTools: ["TypeScript parser (no execution)"],
  },
];
export function detectLanguage(path: string): ProgrammingLanguage | null {
  const ext = path.split(".").pop()?.toLowerCase();
  return (
    languageRegistry.find((l) => l.extensions.includes(ext ?? ""))?.id ?? null
  );
}
export function detectPastedLanguage(
  code: string,
  error = "",
): ProgrammingLanguage | null {
  if (
    /^\s*(?:from \w+ import|import \w+$|def \w+\(|class \w+.*:|print\()/m.test(
      code,
    )
  )
    return "python";
  if (/#include\s*[<"]|\bstd::/.test(code)) return "cpp";
  if (/\bpublic\s+(?:class|static)|System\.out\./.test(code)) return "java";
  if (
    /\binterface\s+\w+|:\s*(?:string|number|boolean)\b|\btype\s+\w+\s*=/.test(
      code,
    )
  )
    return "typescript";
  if (/\b(?:const|let|var|function)\s+|console\./.test(code))
    return "javascript";
  return (
    languageRegistry.find((l) => l.errorPatterns.some((p) => p.test(error)))
      ?.id ?? null
  );
}
export function primaryLanguage(
  files: { path: string; language: ProgrammingLanguage | null }[],
): ProgrammingLanguage {
  const counts = new Map<ProgrammingLanguage, number>();
  for (const f of files)
    if (f.language) counts.set(f.language, (counts.get(f.language) ?? 0) + 1);
  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const tied = ranked.filter((x) => x[1] === ranked[0]?.[1]);
  const configured = languageRegistry.find(
    (l) =>
      tied.some((x) => x[0] === l.id) &&
      files.some((f) => l.configFiles.includes(f.path.split("/").pop() ?? "")),
  );
  return configured?.id ?? ranked[0]?.[0] ?? "python";
}
