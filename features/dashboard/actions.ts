"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth/access";
import { createClient } from "@/lib/supabase/server";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function field(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function buildFallbackSlug(businessName: string, userId: string) {
  const base = businessName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  const suffix = userId.replace(/[^a-z0-9]/gi, "").toLowerCase().slice(0, 6) || "umkm";
  return `${base || "usaha"}-${suffix}`;
}

/**
 * Marks one of the caller's own notifications as read.
 * `mark_notification_read` is scoped to `auth.uid()`, so a forged id belonging
 * to another account simply affects zero rows.
 */
export async function markUmkmNotificationReadAction(formData: FormData) {
  await requireRole("umkm");

  const notificationId = field(formData, "notificationId");
  if (!UUID_PATTERN.test(notificationId)) {
    redirect("/dashboard/notifications?result=validation");
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("mark_notification_read", {
    target_notification_id: notificationId,
  });

  redirect(`/dashboard/notifications?result=${error ? "save" : "saved"}`);
}

type ExistingProfileRow = {
  cover_url: string | null;
  district: string | null;
  latitude: number | null;
  logo_url: string | null;
  longitude: number | null;
  public_slug: string | null;
  storefront_enabled: boolean | null;
  website_url: string | null;
};

export async function saveUmkmSettingsProfileAction(formData: FormData) {
  const { user } = await requireRole("umkm");
  const businessName = field(formData, "businessName");
  const category = field(formData, "category");
  const district = field(formData, "district");
  const address = field(formData, "address");
  const description = field(formData, "description");
  const phoneDigits = field(formData, "phoneDigits").replace(/\D/g, "").replace(/^(?:62|0)+/, "");
  const whatsapp = phoneDigits ? `+62${phoneDigits}` : "";

  if (
    businessName.length < 2 ||
    businessName.length > 120 ||
    category.length > 80 ||
    district.length > 120 ||
    address.length > 300 ||
    description.length > 1500 ||
    (phoneDigits.length > 0 && (phoneDigits.length < 6 || phoneDigits.length > 13))
  ) {
    redirect("/dashboard/settings/profile?result=validation");
  }

  const supabase = await createClient();
  const existingResult = await supabase
    .from("profiles")
    .select(
      "public_slug,district,latitude,longitude,logo_url,cover_url,website_url,storefront_enabled",
    )
    .eq("id", user.id)
    .maybeSingle<ExistingProfileRow>();

  if (existingResult.error) {
    redirect("/dashboard/settings/profile?result=save");
  }

  const existing = existingResult.data;
  const existingSlug = existing?.public_slug?.trim().toLowerCase() ?? "";
  const slug =
    existingSlug.length >= 3 && existingSlug.length <= 80 && SLUG_PATTERN.test(existingSlug)
      ? existingSlug
      : buildFallbackSlug(businessName, user.id);

  const { error } = await supabase.rpc("upsert_business_profile", {
    profile_address: address || null,
    profile_business_name: businessName,
    profile_category: category || null,
    profile_cover_url: existing?.cover_url ?? null,
    profile_description: description || null,
    profile_district: district || null,
    profile_latitude: existing?.latitude ?? null,
    profile_logo_url: existing?.logo_url ?? null,
    profile_longitude: existing?.longitude ?? null,
    profile_slug: slug,
    profile_storefront_enabled: existing?.storefront_enabled ?? false,
    profile_website_url: existing?.website_url ?? null,
    profile_whatsapp: whatsapp || null,
  });

  if (error) {
    console.error("UMKM settings profile save failed", { code: error.code, message: error.message });
    redirect(`/dashboard/settings/profile?result=${error.code === "23505" ? "duplicate" : "save"}`);
  }

  revalidatePath("/dashboard/settings");
  revalidatePath("/dashboard/profile");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/activity");
  revalidatePath(`/umkm/${slug}`);
  redirect("/dashboard/settings/profile?result=saved");
}

export async function saveUmkmNotificationPreferencesAction(formData: FormData) {
  await requireRole("umkm");

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_notification_preferences", {
    enable_in_app: formData.get("inApp") === "on",
    enable_jobs: formData.get("jobs") === "on",
    enable_orders: formData.get("orders") === "on",
    enable_pools: formData.get("pools") === "on",
    enable_ratings: formData.get("ratings") === "on",
  });

  if (error) {
    console.error("UMKM notification preferences save failed", { code: error.code, message: error.message });
    redirect("/dashboard/settings/operations?result=save");
  }

  revalidatePath("/dashboard/settings");
  revalidatePath("/dashboard/notifications");
  redirect("/dashboard/settings/operations?result=saved");
}
