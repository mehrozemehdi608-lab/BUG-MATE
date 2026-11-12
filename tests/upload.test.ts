import test from "node:test";
import assert from "node:assert/strict";
import { validateSourceFile, MAX_SOURCE_BYTES } from "../src/lib/upload.ts";
test("accepts every supported source extension and ZIP for server inspection", () => {
  for (const name of [
    "x.py",
    "x.cpp",
    "x.java",
    "x.js",
    "x.ts",
    "x.TSX",
    "x.mjs",
    "x.cjs",
    "project.ZIP",
  ])
    assert.equal(validateSourceFile(name, 100), null);
});
test("rejects oversized, empty and unsupported source uploads", () => {
  assert.match(validateSourceFile("x.py", MAX_SOURCE_BYTES + 1)!, /size limit/);
  assert.match(validateSourceFile("x.py", 0)!, /empty/);
  for (const name of ["x.exe", "x.py.exe", "x.html", "x"])
    assert.ok(validateSourceFile(name, 100));
});
