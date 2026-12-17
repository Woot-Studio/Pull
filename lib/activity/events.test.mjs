import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ACTIVITY_EVENT_TYPES,
  activityEventLabel,
  expectedRoleForActivity,
  parseActivityEventType,
} from "./events.ts";

test("ACTIVITY_EVENT_TYPES covers all 24 database audit events including pool.left and pool.deleted", () => {
  assert.equal(ACTIVITY_EVENT_TYPES.length, 24);
  assert.equal(parseActivityEventType("pool.left"), "pool.left");
  assert.equal(parseActivityEventType("pool.deleted"), "pool.deleted");
  assert.equal(activityEventLabel("pool.left"), "Keluar dari pool");
  assert.equal(activityEventLabel("pool.deleted"), "Menghapus pool");
  assert.equal(expectedRoleForActivity("pool.left"), "umkm");
  assert.equal(parseActivityEventType("unknown.event"), null);
  assert.equal(activityEventLabel("unknown.event"), "Aktivitas sistem");
});
