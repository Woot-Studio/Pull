import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";
import { formatDate, formatDateTime } from "./format.ts";

test("formatDate and formatDateTime format UTC timestamps in Asia/Jakarta regardless of host timezone", () => {
  // 20:30 UTC is 03:30 WIB on the next calendar day (18 Des 2026).
  assert.equal(formatDate("2026-12-17T20:30:00Z"), "18 Des 2026");
  assert.equal(formatDateTime("2026-12-17T20:30:00Z"), "18 Des 2026, 03.30");
  assert.equal(formatDate("2026-12-17T01:05:00Z"), "17 Des 2026");
  assert.equal(formatDateTime("2026-12-17T01:05:00Z"), "17 Des 2026, 08.05");

  const script =
    "import { formatDate, formatDateTime } from './features/umkm-core/format.ts';" +
    "console.log(JSON.stringify([formatDate('2026-12-17T20:30:00Z'), formatDateTime('2026-12-17T20:30:00Z')]));";

  for (const tz of ["UTC", "America/Los_Angeles", "Asia/Tokyo"]) {
    const out = execFileSync(
      process.execPath,
      ["--disable-warning=MODULE_TYPELESS_PACKAGE_JSON", "--experimental-strip-types", "--input-type=module", "-e", script],
      { env: { ...process.env, TZ: tz }, encoding: "utf8" },
    ).trim();
    assert.deepEqual(JSON.parse(out), ["18 Des 2026", "18 Des 2026, 03.30"], tz);
  }
});

test("formatDate and formatDateTime handle null and invalid timestamps", () => {
  assert.equal(formatDate(null), "Belum ditentukan");
  assert.equal(formatDate("not-a-date"), "Tanggal tidak tersedia");
  assert.equal(formatDateTime("not-a-date"), "Waktu tidak tersedia");
});
