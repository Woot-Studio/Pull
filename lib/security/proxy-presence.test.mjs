import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import ts from "typescript";

let presenceUser = { id: "user-1" };
let presenceError = null;

function createPresenceClient() {
  return {
    auth: {
      async getUser() {
        return { data: { user: presenceUser } };
      },
    },
    async rpc() {
      return { error: presenceError };
    },
  };
}

const mocks = new Map([
  ["mock:next/server", "export class NextRequest {}\n"],
  [
    "mock:@/lib/supabase/middleware",
    "export function createClient() { return { supabase: { auth: { getUser: async () => ({}) } }, getResponse: () => new Response() }; }\n",
  ],
  [
    "mock:@/lib/security/content-security-policy",
    "export const CSP_HEADER = 'Content-Security-Policy'; export function buildContentSecurityPolicy() { return ''; } export function createNonce() { return 'n'; } export function usesNoncePolicy() { return false; }\n",
  ],
  [
    "mock:@/lib/supabase/server",
    "export async function createClient() { return globalThis.__PULL_TEST_PRESENCE_CLIENT__(); }\n",
  ],
]);

globalThis.__PULL_TEST_PRESENCE_CLIENT__ = createPresenceClient;

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (mocks.has(`mock:${specifier}`)) {
      return { url: `mock:${specifier}`, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (mocks.has(url)) {
      return { format: "module", source: mocks.get(url), shortCircuit: true };
    }
    return nextLoad(url, context);
  },
});

const { config } = await import("../../proxy.ts");
const { POST: postPresence } = await import("../../app/api/presence/route.ts");

test("proxy.ts matcher excludes health, cron, presence, static assets, and prerendered pages while matching app routes", () => {
  assert.equal(config.matcher.length, 1);
  const matcher = new RegExp(`^${config.matcher[0]}$`);

  for (const skipped of [
    "/api/health",
    "/api/maintenance/retention",
    "/api/notifications/digest",
    "/api/presence",
    "/api/presence/",
    "/showcase",
    "/privacy",
    "/terms",
    "/_next/static/chunks/app.js",
    "/sw.js",
    "/manifest.webmanifest",
  ]) {
    assert.equal(matcher.test(skipped), false, `Expected matcher to skip ${skipped}`);
  }

  for (const matched of [
    "/",
    "/dashboard",
    "/dashboard/pools",
    "/supplier",
    "/worker/jobs",
    "/admin/kyc",
    "/api/other",
  ]) {
    assert.equal(matcher.test(matched), true, `Expected matcher to include ${matched}`);
  }
});

test("POST /api/presence sets Cache-Control: no-store across 401, 503, and 200 responses", async () => {
  presenceUser = null;
  presenceError = null;
  const unauth = await postPresence();
  assert.equal(unauth.status, 401);
  assert.equal(unauth.headers.get("cache-control"), "no-store");
  assert.deepEqual(await unauth.json(), { ok: false });

  presenceUser = { id: "user-1" };
  presenceError = { message: "db down" };
  const failing = await postPresence();
  assert.equal(failing.status, 503);
  assert.equal(failing.headers.get("cache-control"), "no-store");
  assert.deepEqual(await failing.json(), { ok: false });

  presenceError = null;
  const ok = await postPresence();
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get("cache-control"), "no-store");
  assert.deepEqual(await ok.json(), { ok: true });
});

test("supplier route segment defines Next.js 16 error ({ retry }) and loading boundaries", () => {
  const errorSrc = readFileSync(new URL("../../app/(protected)/supplier/error.tsx", import.meta.url), "utf8");
  const loadingSrc = readFileSync(new URL("../../app/(protected)/supplier/loading.tsx", import.meta.url), "utf8");

  const runBoundary = (tsxSource, mockModule) => {
    const js = ts.transpileModule(tsxSource, {
      compilerOptions: {
        jsx: ts.JsxEmit.ReactJSX,
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText;
    const mod = { exports: {} };
    const req = (id) => {
      if (id === "react/jsx-runtime") {
        return { jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }) };
      }
      return mockModule(id);
    };
    new Function("exports", "require", "module", js)(mod.exports, req, mod);
    return mod.exports.default;
  };

  const retry = () => {};
  const RouteErrorFeedback = Symbol("RouteErrorFeedback");
  const SupplierError = runBoundary(errorSrc, (id) => {
    assert.equal(id, "@/components/route-error-feedback");
    return { RouteErrorFeedback };
  });
  const errorElement = SupplierError({ retry });
  assert.equal(errorElement.type, RouteErrorFeedback);
  assert.equal(errorElement.props.retry, retry);
  assert.match(errorElement.props.title, /supplier/i);

  const RouteLoading = Symbol("RouteLoading");
  const SupplierLoading = runBoundary(loadingSrc, (id) => {
    assert.equal(id, "@/components/route-loading");
    return { RouteLoading };
  });
  const loadingElement = SupplierLoading();
  assert.equal(loadingElement.type, RouteLoading);
  assert.match(loadingElement.props.label, /supplier/i);
});
