import assert from "node:assert/strict";
import { test } from "node:test";
import { validatedContactDestination } from "./contact-destination.ts";

test("validatedContactDestination preserves mobile-friendly wa.me links", () => {
  const destination = validatedContactDestination("https://wa.me/6281234567890?text=Halo", "whatsapp");
  assert.equal(destination?.toString(), "https://wa.me/6281234567890?text=Halo");
});

test("validatedContactDestination normalizes web.whatsapp.com and api.whatsapp.com to wa.me", () => {
  assert.equal(
    validatedContactDestination("https://web.whatsapp.com/send?phone=6281234567890&text=Tes", "whatsapp")?.toString(),
    "https://wa.me/6281234567890?text=Tes",
  );
  assert.equal(
    validatedContactDestination("https://api.whatsapp.com/send?phone=6281234567890", "whatsapp")?.toString(),
    "https://wa.me/6281234567890",
  );
});

test("validatedContactDestination rejects unsafe WhatsApp and website targets", () => {
  assert.equal(validatedContactDestination("http://wa.me/6281234567890", "whatsapp"), null);
  assert.equal(validatedContactDestination("https://wa.me/123", "whatsapp"), null);
  assert.equal(validatedContactDestination("https://wa.me/6281234567890#frag", "whatsapp"), null);
  assert.equal(validatedContactDestination("https://wa.me/6281234567890?evil=1", "whatsapp"), null);
  assert.equal(validatedContactDestination("https://user:pass@example.com", "website"), null);
  assert.equal(validatedContactDestination("http://example.com", "website"), null);
  assert.equal(
    validatedContactDestination("https://toko-batik.example/katalog", "website")?.toString(),
    "https://toko-batik.example/katalog",
  );
});
