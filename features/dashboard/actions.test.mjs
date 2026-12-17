import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

const rpcCalls = [];
let existingProfileRow = null;

function createMockSupabaseClient() {
  return {
    from() {
      return {
        select() {
          return {
            eq() {
              return {
                async maybeSingle() {
                  return { data: existingProfileRow, error: null };
                },
              };
            },
          };
        },
      };
    },
    async rpc(fn, args) {
      rpcCalls.push({ fn, args });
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
  ["mock:next/cache", "export function revalidatePath() {}\n"],
  [
    "mock:next/navigation",
    "export function redirect(url) { throw new globalThis.__PULL_TEST_REDIRECT__(url); }\n",
  ],
  [
    "mock:@/lib/auth/access",
    "export async function requireRole() { return { role: 'umkm', user: { id: '22222222-2222-4222-8222-222222222222' }, profile: null }; }\n",
  ],
  [
    "mock:@/lib/supabase/server",
    "export async function createClient() { return globalThis.__PULL_TEST_DASHBOARD_CLIENT__(); }\n",
  ],
]);

globalThis.__PULL_TEST_REDIRECT__ = RedirectSignal;
globalThis.__PULL_TEST_DASHBOARD_CLIENT__ = createMockSupabaseClient;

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

const { saveUmkmSettingsProfileAction } = await import("./actions.ts");

async function runSave(entries) {
  const formData = new FormData();
  for (const [key, value] of Object.entries(entries)) {
    formData.set(key, value);
  }
  try {
    await saveUmkmSettingsProfileAction(formData);
    assert.fail("Expected saveUmkmSettingsProfileAction to redirect");
  } catch (error) {
    if (error instanceof RedirectSignal) return error.url;
    throw error;
  }
}

test("saveUmkmSettingsProfileAction normalizes phoneDigits after stripping non-digits and leading 62/0", async () => {
  existingProfileRow = {
    public_slug: "toko-maju",
    district: "Laweyan",
    latitude: null,
    longitude: null,
    logo_url: null,
    cover_url: null,
    website_url: null,
    storefront_enabled: false,
  };

  for (const [input, expected] of [
    ["+62 812-3456-7890", "+6281234567890"],
    ["6281234567890", "+6281234567890"],
    ["(0812) 3456-7890", "+6281234567890"],
    ["081234567890", "+6281234567890"],
    ["", null],
  ]) {
    rpcCalls.length = 0;
    const url = await runSave({ businessName: "Toko Maju", phoneDigits: input });
    assert.equal(url, "/dashboard/settings/profile?result=saved", input);
    assert.equal(rpcCalls[0].fn, "upsert_business_profile");
    assert.equal(rpcCalls[0].args.profile_whatsapp, expected, input);
  }

  rpcCalls.length = 0;
  const badPhone = await runSave({ businessName: "Toko Maju", phoneDigits: "+62 12345" });
  assert.equal(badPhone, "/dashboard/settings/profile?result=validation");
  assert.equal(rpcCalls.length, 0);
});

test("saveUmkmSettingsProfileAction clears district when blank and defaults storefront_enabled to false", async () => {
  rpcCalls.length = 0;
  existingProfileRow = {
    public_slug: "toko-maju",
    district: "Laweyan",
    latitude: null,
    longitude: null,
    logo_url: null,
    cover_url: null,
    website_url: null,
    storefront_enabled: null,
  };

  await runSave({ businessName: "Toko Maju", district: "   " });
  assert.equal(rpcCalls[0].args.profile_district, null);
  assert.equal(rpcCalls[0].args.profile_storefront_enabled, false);

  rpcCalls.length = 0;
  existingProfileRow = null;
  await runSave({ businessName: "Toko Baru", district: "" });
  assert.equal(rpcCalls[0].args.profile_district, null);
  assert.equal(rpcCalls[0].args.profile_storefront_enabled, false);

  rpcCalls.length = 0;
  existingProfileRow = {
    public_slug: "toko-maju",
    district: null,
    latitude: null,
    longitude: null,
    logo_url: null,
    cover_url: null,
    website_url: null,
    storefront_enabled: true,
  };
  await runSave({ businessName: "Toko Maju", district: "Banjarsari" });
  assert.equal(rpcCalls[0].args.profile_district, "Banjarsari");
  assert.equal(rpcCalls[0].args.profile_storefront_enabled, true);
});
