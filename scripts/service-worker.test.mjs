import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const source = readFileSync(new URL("../public/sw.js", import.meta.url), "utf8");

function createMemoryCaches(initialNames = []) {
  const store = new Map(initialNames.map((name) => [name, new Map()]));
  return {
    store,
    async keys() {
      return [...store.keys()];
    },
    async delete(name) {
      return store.delete(name);
    },
    async match(request) {
      const key = typeof request === "string" ? request : request.url;
      for (const cache of store.values()) {
        if (cache.has(key)) return cache.get(key);
      }
      return undefined;
    },
    async open(name) {
      if (!store.has(name)) store.set(name, new Map());
      const bucket = store.get(name);
      return {
        async keys() {
          return [...bucket.keys()];
        },
        async match(request) {
          const key = typeof request === "string" ? request : request.url;
          return bucket.get(key);
        },
        async put(request, response) {
          const key = typeof request === "string" ? request : request.url;
          bucket.set(key, response);
        },
        async delete(request) {
          const key = typeof request === "string" ? request : request.url;
          return bucket.delete(key);
        },
      };
    },
  };
}

function loadWorker({ request = fetch, caches = createMemoryCaches() } = {}) {
  const listeners = new Map();
  runInNewContext(source, {
    caches,
    fetch: request,
    Response,
    URL,
    self: {
      addEventListener: (event, handler) => listeners.set(event, handler),
      location: { origin: "https://pull.example" },
      clients: { claim: async () => {} },
      skipWaiting: async () => {},
    },
  });
  return listeners;
}

function dispatchFetch(listeners, request) {
  let response;
  listeners.get("fetch")({
    request: { method: "GET", ...request },
    respondWith(value) {
      response = value;
    },
  });
  return response;
}

test("offline navigation explains the connection failure even with no cached pages", async () => {
  const listeners = loadWorker({
    request: async () => {
      throw new TypeError("offline");
    },
  });
  const response = await dispatchFetch(listeners, {
    mode: "navigate",
    url: "https://pull.example/dashboard/jobs",
  });
  assert.equal(response?.status, 503);
  assert.match(response.headers.get("content-type"), /text\/html/);
  assert.match(await response.text(), /Tidak ada koneksi/);
});

test("online navigation preserves the server response", async () => {
  const serverResponse = Response.redirect("https://pull.example/");
  const listeners = loadWorker({ request: async () => serverResponse });
  assert.equal(
    await dispatchFetch(listeners, { mode: "navigate", url: "https://pull.example/dashboard/jobs" }),
    serverResponse,
  );
});

test("immutable /_next/static/ assets are cached and served when offline", async () => {
  const caches = createMemoryCaches();
  let online = true;
  const listeners = loadWorker({
    caches,
    request: async () => {
      if (!online) throw new TypeError("offline");
      return new Response("console.log('chunk')", { status: 200 });
    },
  });

  const first = await dispatchFetch(listeners, {
    destination: "script",
    mode: "cors",
    url: "https://pull.example/_next/static/chunks/app.js",
  });
  assert.equal(first?.status, 200);

  online = false;
  const cached = await dispatchFetch(listeners, {
    destination: "script",
    mode: "cors",
    url: "https://pull.example/_next/static/chunks/app.js",
  });
  assert.equal(cached?.status, 200);
  assert.equal(await cached.text(), "console.log('chunk')");
});

test("uncached offline static assets return a valid 503 Response instead of undefined", async () => {
  const listeners = loadWorker({
    request: async () => {
      throw new TypeError("offline");
    },
  });
  const response = await dispatchFetch(listeners, {
    destination: "image",
    mode: "no-cors",
    url: "https://pull.example/Logo(Pull).svg",
  });
  assert.ok(response instanceof Response);
  assert.equal(response.status, 503);
});

test("API and authenticated data endpoints are never intercepted or cached", async () => {
  const caches = createMemoryCaches();
  const listeners = loadWorker({
    caches,
    request: async () => new Response("{\"ok\":true}", { status: 200 }),
  });

  const apiResult = dispatchFetch(listeners, {
    destination: "",
    mode: "cors",
    url: "https://pull.example/api/health",
  });
  assert.equal(apiResult, undefined);
  assert.equal(caches.store.size, 0);
});

test("activation removes obsolete Pull caches without deleting unrelated caches", async () => {
  const deleted = [];
  const listeners = loadWorker({
    caches: {
      keys: async () => ["pull-static-v6", "pull-map-v1", "another-app-cache"],
      delete: async (key) => deleted.push(key),
    },
  });
  let activation;
  listeners.get("activate")({
    waitUntil(value) {
      activation = value;
    },
  });
  await activation;
  assert.deepEqual(deleted, ["pull-static-v6"]);
});
