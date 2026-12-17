import { NextResponse, type NextRequest } from "next/server";
import { isCoreSetupError } from "@/features/umkm-core/errors";
import { validatedContactDestination } from "@/lib/security/contact-destination";
import { getRequestViewerKey } from "@/lib/security/request-viewer-key";
import { createClient } from "@/lib/supabase/server";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function profileRedirect(request: NextRequest, slug: string, status: string) {
  const destination = new URL(`/umkm/${encodeURIComponent(slug)}`, request.url);
  destination.searchParams.set("contact", status);
  return NextResponse.redirect(destination, 302);
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug: rawSlug } = await context.params;
  const slug = rawSlug.trim().toLowerCase();
  if (slug.length < 3 || slug.length > 80 || !SLUG_PATTERN.test(slug)) {
    return NextResponse.redirect(new URL("/", request.url), 302);
  }

  const rawChannel = request.nextUrl.searchParams.get("channel");
  if (rawChannel !== "whatsapp" && rawChannel !== "website") {
    return profileRedirect(request, slug, "unavailable");
  }

  const client = await createClient();
  const result = await client.rpc("record_contact_redirect", {
    contact_channel: rawChannel,
    profile_slug: slug,
    viewer_key: await getRequestViewerKey(),
  });
  if (result.error) {
    return profileRedirect(
      request,
      slug,
      isCoreSetupError(result.error) ? "setup" : "unavailable",
    );
  }

  const destination = validatedContactDestination(result.data, rawChannel);
  if (!destination) return profileRedirect(request, slug, "unavailable");
  return NextResponse.redirect(destination, 307);
}
