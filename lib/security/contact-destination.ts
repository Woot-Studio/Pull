/**
 * Validates and normalizes a public UMKM contact redirect target returned by
 * `record_contact_redirect`.
 *
 * WhatsApp targets normalize to `https://wa.me/<digits>` so links open the
 * native WhatsApp app on Android/iOS as well as WhatsApp Desktop/Web on
 * desktop browsers.
 */
export function validatedContactDestination(
  value: unknown,
  channel: "website" | "whatsapp",
): URL | null {
  if (typeof value !== "string") return null;

  try {
    const url = new URL(value);
    if (url.username || url.password) return null;

    if (channel === "whatsapp") {
      if (url.protocol !== "https:" || url.hash) return null;

      if (url.hostname === "wa.me" && /^\/[0-9]{8,15}$/.test(url.pathname)) {
        const allowedKeys = [...url.searchParams.keys()].every((key) => key === "text");
        if (!allowedKeys) return null;
        const destination = new URL(`https://wa.me${url.pathname}`);
        const message = url.searchParams.get("text");
        if (message) destination.searchParams.set("text", message);
        return destination;
      }

      if (
        (url.hostname === "api.whatsapp.com" || url.hostname === "web.whatsapp.com") &&
        url.pathname === "/send"
      ) {
        const phone = url.searchParams.get("phone");
        const allowedKeys = [...url.searchParams.keys()].every(
          (key) => key === "phone" || key === "text",
        );
        if (!phone || !/^[0-9]{8,15}$/.test(phone) || !allowedKeys) return null;
        const destination = new URL(`https://wa.me/${phone}`);
        const message = url.searchParams.get("text");
        if (message) destination.searchParams.set("text", message);
        return destination;
      }

      return null;
    }

    return url.protocol === "https:" && Boolean(url.hostname) ? url : null;
  } catch {
    return null;
  }
}
