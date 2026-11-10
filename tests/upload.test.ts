import test from "node:test";
import assert from "node:assert/strict";
import { validateSourceFile, MAX_SOURCE_BYTES } from "../src/lib/upload.ts";
test("accepts supported source files", () => {
  for (const name of ["x.py", "x.cpp", "x.java", "x.js", "x.ts", "x.TSX"])
    assert.equal(validateSourceFile(name, 100), null);
});
test("rejects oversized, empty, binary extensions and disguised uploads", () => {
  assert.match(validateSourceFile("x.py", MAX_SOURCE_BYTES + 1)!, /1 MB/);
  assert.match(validateSourceFile("x.py", 0)!, /empty/);
  for (const name of ["x.exe", "x.py.exe", "x.html", "x"])
    assert.ok(validateSourceFile(name, 10));
});
test("ZIP is explicitly unavailable, case-insensitively", () => {
  assert.match(validateSourceFile("project.ZIP", 100)!, /Phase 2/);
});
