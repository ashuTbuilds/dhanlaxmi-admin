import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { formatCountIN, formatDateDDMMYYYY, formatPaiseToInr } from "../src/lib/format";
import nextConfig from "../next.config";

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void | Promise<void>) {
  return Promise.resolve()
    .then(fn)
    .then(() => {
      passed += 1;
      console.log(`PASS  ${name}`);
    })
    .catch((err) => {
      failed += 1;
      console.error(`FAIL  ${name}: ${err instanceof Error ? err.message : String(err)}`);
    });
}

async function main() {
  await test("formatPaiseToInr formats Indian grouping from integer paise", () => {
    assert.equal(formatPaiseToInr(0, true), "₹0.00");
    assert.equal(formatPaiseToInr(10000000, false), "₹1,00,000");
    assert.equal(formatPaiseToInr(10000050, true), "₹1,00,000.50");
    assert.equal(formatPaiseToInr(-500000, true), "-₹5,000.00");
    assert.equal(formatPaiseToInr(null), "—");
  });

  await test("formatCountIN formats counts with Indian grouping", () => {
    assert.equal(formatCountIN(0), "0");
    assert.equal(formatCountIN(125000), "1,25,000");
    assert.equal(formatCountIN(undefined), "—");
  });

  await test("formatDateDDMMYYYY outputs DD/MM/YYYY in Asia/Kolkata", () => {
    assert.equal(formatDateDDMMYYYY("2026-12-02T06:00:00Z"), "02/12/2026");
    assert.equal(formatDateDDMMYYYY(null), "—");
  });

  await test("nextConfig enforces noindex and security headers", async () => {
    const headersFn = nextConfig.headers;
    assert.ok(headersFn, "headers() must be configured in next.config.ts");
    const rules = await headersFn();
    const globalRule = rules.find((r) => r.source === "/(.*)");
    assert.ok(globalRule, "Global header rule /(.*) must exist");
    const headerMap = new Map(globalRule.headers.map((h) => [h.key, h.value]));
    assert.equal(headerMap.get("X-Robots-Tag"), "noindex, nofollow, noarchive");
    assert.equal(headerMap.get("X-Frame-Options"), "DENY");
    assert.equal(headerMap.get("X-Content-Type-Options"), "nosniff");
  });

  await test("generated database types exist and contain core lender tables", () => {
    const dbTypesPath = path.resolve(process.cwd(), "src/types/database.ts");
    assert.ok(fs.existsSync(dbTypesPath), "src/types/database.ts must exist");
    const content = fs.readFileSync(dbTypesPath, "utf8");
    assert.ok(content.includes("customers:"), "customers table missing in generated types");
    assert.ok(content.includes("loans:"), "loans table missing in generated types");
    assert.ok(content.includes("payments:"), "payments table missing in generated types");
  });

  console.log(`\nSummary: ${passed} passed, ${failed} failed`);
  if (failed > 0) {
    process.exit(1);
  }
}

void main();
