import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const rpcCalls = [];
let publicProfilePayload = null;

function createMockSupabaseClient() {
  return {
    async rpc(fn, args) {
      rpcCalls.push({ fn, args });
      if (fn === "get_public_umkm_profile") {
        return { data: publicProfilePayload, error: null };
      }
      return { data: null, error: null };
    },
  };
}

class RedirectSignal extends Error {
  constructor(url) {
    super(`NEXT_REDIRECT:${url}`);
    this.url = url;
  }
}

const mocks = new Map([
  ["mock:server-only", "export {};\n"],
  ["mock:next/cache", "export function revalidatePath() {}\n"],
  [
    "mock:next/navigation",
    "export function redirect(url) { throw new globalThis.__PULL_TEST_REDIRECT__(url); }\n",
  ],
  [
    "mock:@/lib/auth/access",
    "export async function requireRole() { return { role: 'umkm', user: { id: '11111111-1111-4111-8111-111111111111' }, profile: null }; }\n",
  ],
  [
    "mock:@/lib/security/request-viewer-key",
    "export async function getRequestViewerKey() { return 'viewer-hash'; }\n",
  ],
  [
    "mock:@/lib/supabase/server",
    "export async function createClient() { return globalThis.__PULL_TEST_CREATE_CLIENT__(); }\n",
  ],
]);

globalThis.__PULL_TEST_REDIRECT__ = RedirectSignal;
globalThis.__PULL_TEST_CREATE_CLIENT__ = createMockSupabaseClient;

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (mocks.has(`mock:${specifier}`)) {
      return { url: `mock:${specifier}`, shortCircuit: true };
    }
    if (specifier.startsWith(".") && context.parentURL?.startsWith("file:")) {
      const parentPath = fileURLToPath(context.parentURL);
      const base = new URL(specifier, `file:///${parentPath.replace(/\\/g, "/")}`);
      const candidate = fileURLToPath(base);
      if (!existsSync(candidate) && existsSync(`${candidate}.ts`)) {
        return { url: `${base.href}.ts`, shortCircuit: true };
      }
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

const { getPublicUmkmProfile } = await import("./data.ts");
const { upsertBusinessProductAction, upsertBusinessProfileAction } = await import("./actions.ts");

async function captureRedirect(action, formData) {
  try {
    await action(formData);
    assert.fail("Expected action to redirect");
  } catch (error) {
    if (error instanceof RedirectSignal) return error.url;
    throw error;
  }
}

function makeForm(entries) {
  const formData = new FormData();
  for (const [key, value] of Object.entries(entries)) {
    formData.set(key, value);
  }
  return formData;
}

test("getPublicUmkmProfile drops http:, credentialed, and invalid media URLs while keeping https:", async () => {
  rpcCalls.length = 0;
  publicProfilePayload = {
    slug: "toko-solo",
    business_name: "Toko Solo",
    logo_url: "http://cdn.example.com/logo.png",
    cover_url: "https://user:pass@cdn.example.com/cover.png",
    products: [
      {
        id: "prod-1",
        name: "Beras",
        category: "Pangan",
        unit: "kg",
        price: 15000,
        image_url: "https://cdn.example.com/beras.png",
      },
      {
        id: "prod-2",
        name: "Gula",
        category: "Pangan",
        unit: "kg",
        price: 14000,
        image_url: "javascript:alert(1)",
      },
    ],
    reviews: [],
  };

  const result = await getPublicUmkmProfile("toko-solo");
  assert.equal(result.kind, "ok");
  assert.equal(result.profile.logoUrl, null);
  assert.equal(result.profile.coverUrl, null);
  assert.equal(result.profile.products[0].imageUrl, "https://cdn.example.com/beras.png");
  assert.equal(result.profile.products[1].imageUrl, null);

  publicProfilePayload.logo_url = "https://cdn.example.com/logo.png";
  const validResult = await getPublicUmkmProfile("toko-solo");
  assert.equal(validResult.kind, "ok");
  assert.equal(validResult.profile.logoUrl, "https://cdn.example.com/logo.png");
});

test("upsertBusinessProfileAction and upsertBusinessProductAction reject non-HTTPS URLs", async () => {
  const baseProfile = {
    slug: "toko-solo",
    businessName: "Toko Solo",
    logoUrl: "https://cdn.example.com/logo.png",
    coverUrl: "https://cdn.example.com/cover.png",
    websiteUrl: "https://toko.example.com",
  };

  for (const [field, badUrl] of [
    ["logoUrl", "http://cdn.example.com/logo.png"],
    ["coverUrl", "http://cdn.example.com/cover.png"],
    ["websiteUrl", "http://toko.example.com"],
    ["logoUrl", "https://user:pass@cdn.example.com/logo.png"],
    ["logoUrl", "javascript:alert(1)"],
  ]) {
    rpcCalls.length = 0;
    const url = await captureRedirect(
      upsertBusinessProfileAction,
      makeForm({ ...baseProfile, [field]: badUrl }),
    );
    assert.equal(url, "/dashboard/profile?error=validation", `${field}=${badUrl}`);
    assert.equal(rpcCalls.length, 0);
  }

  rpcCalls.length = 0;
  const profileSuccess = await captureRedirect(upsertBusinessProfileAction, makeForm(baseProfile));
  assert.equal(profileSuccess, "/dashboard/profile?success=profile-saved");
  assert.equal(rpcCalls[0].fn, "upsert_business_profile");
  assert.equal(rpcCalls[0].args.profile_logo_url, "https://cdn.example.com/logo.png");

  rpcCalls.length = 0;
  const badProductUrl = await captureRedirect(
    upsertBusinessProductAction,
    makeForm({
      name: "Beras",
      category: "Pangan",
      unit: "kg",
      price: "15000",
      imageUrl: "http://cdn.example.com/item.png",
    }),
  );
  assert.equal(badProductUrl, "/dashboard/profile?error=validation");
  assert.equal(rpcCalls.length, 0);

  const okProductUrl = await captureRedirect(
    upsertBusinessProductAction,
    makeForm({
      name: "Beras",
      category: "Pangan",
      unit: "kg",
      price: "15000",
      imageUrl: "https://cdn.example.com/item.png",
    }),
  );
  assert.equal(okProductUrl, "/dashboard/profile?success=product-saved");
  assert.equal(rpcCalls[0].fn, "upsert_business_product");
  assert.equal(rpcCalls[0].args.product_image_url, "https://cdn.example.com/item.png");
});

test("worker-pages safeUrl permits only https: URLs", () => {
  const source = readFileSync(new URL("../worker-core/worker-pages.tsx", import.meta.url), "utf8");
  const match = source.match(/function safeUrl\([\s\S]*?\n\}/);
  assert.ok(match, "Expected safeUrl helper in worker-pages.tsx");
  const js = ts.transpileModule(`${match[0]}\nreturn safeUrl;`, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const safeUrl = new Function(js)();

  assert.equal(safeUrl("https://cdn.example.com/logo.png"), "https://cdn.example.com/logo.png");
  assert.equal(safeUrl("http://cdn.example.com/logo.png"), null);
  assert.equal(safeUrl("javascript:alert(1)"), null);
  assert.equal(safeUrl(""), null);
  assert.equal(safeUrl(null), null);
});
