import assert from "node:assert/strict";
import { test } from "node:test";
import { extractClientAddress } from "./client-address.ts";

function makeHeaders(entries) {
  const map = new Map(Object.entries(entries).map(([k, v]) => [k.toLowerCase(), v]));
  return {
    get(name) {
      return map.get(name.toLowerCase()) ?? null;
    },
  };
}

test("extractClientAddress prefers x-real-ip over spoofed x-forwarded-for", () => {
  const headers = makeHeaders({
    "x-forwarded-for": "198.51.100.99, 203.0.113.10",
    "x-real-ip": "203.0.113.10",
  });
  assert.equal(extractClientAddress(headers), "203.0.113.10");
});

test("extractClientAddress uses x-vercel-forwarded-for when x-real-ip is absent", () => {
  const headers = makeHeaders({
    "x-forwarded-for": "198.51.100.99, 203.0.113.22",
    "x-vercel-forwarded-for": "203.0.113.22",
  });
  assert.equal(extractClientAddress(headers), "203.0.113.22");
});

test("extractClientAddress falls back to rightmost x-forwarded-for hop to resist prepended spoofing", () => {
  const headers = makeHeaders({
    "x-forwarded-for": "198.51.100.1, 198.51.100.2, 203.0.113.45",
  });
  assert.equal(extractClientAddress(headers), "203.0.113.45");
});

test("extractClientAddress returns null when no address headers exist", () => {
  assert.equal(extractClientAddress(makeHeaders({})), null);
});
