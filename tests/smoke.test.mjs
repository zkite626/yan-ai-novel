import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";

test("env example exists", async () => {
  const cwd = process.cwd();
  const envPath = path.resolve(cwd, ".env.example");
  const content = await fs.readFile(envPath, "utf8");
  assert.ok(content.includes("LLM_PROVIDER=deepseek"));
});

test("templates are available", async () => {
  const cwd = process.cwd();
  const chars = await fs.readFile(path.resolve(cwd, "public", "templates", "characters.json"), "utf8");
  assert.ok(chars.length > 10);
});
