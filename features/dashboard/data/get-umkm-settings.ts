import "server-only";

import { resolveUmkmDashboardUser } from "@/features/dashboard/data/resolve-umkm-dashboard-user";
import { isPhoneVerificationEnabled } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export type UmkmNotificationPreferences = {
  inApp: boolean;
  jobs: boolean;
  orders: boolean;
  pools: boolean;
  ratings: boolean;
};

export type UmkmSettingsProfile = {
  address: string;
  businessName: string;
  category: string;
  description: string;
  district: string;
  kycStatus: string;
  phone: string;
  publicSlug: string;
  storefrontEnabled: boolean;
  verificationLevel: number;
  whatsappVerified: boolean;
};

export type UmkmSettingsData = {
  businessName: string;
  ownerName: string;
  phoneVerificationEnabled: boolean;
  preferences: UmkmNotificationPreferences;
  profile: UmkmSettingsProfile;
  profileCompletion: number;
  userId: string;
  verificationLevel: number;
  whatsappVerified: boolean;
};

type SettingsProfileRow = {
  business_address: string | null;
  business_category: string | null;
  business_description: string | null;
  business_name: string | null;
  district: string | null;
  headline: string | null;
  kyc_status: string | null;
  phone: string | null;
  public_slug: string | null;
  storefront_enabled: boolean | null;
  verification_level: number | null;
  whatsapp_verified_at: string | null;
};

type PreferencesRow = {
  in_app_enabled: boolean | null;
  jobs_enabled: boolean | null;
  orders_enabled: boolean | null;
  pools_enabled: boolean | null;
  ratings_enabled: boolean | null;
};

function clean(value: string | null | undefined) {
  return typeof value === "string" ? value.trim() : "";
}

function bool(value: boolean | null | undefined, fallback = true) {
  return typeof value === "boolean" ? value : fallback;
}

export async function getUmkmSettingsData(): Promise<UmkmSettingsData> {
  const dashboardUser = await resolveUmkmDashboardUser();
  const supabase = await createClient();

  const [profileResult, preferencesResult] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "public_slug,business_name,business_description,business_category,headline,business_address,district,phone,storefront_enabled,whatsapp_verified_at,kyc_status,verification_level",
      )
      .eq("id", dashboardUser.userId)
      .maybeSingle<SettingsProfileRow>(),
    supabase
      .from("notification_preferences")
      .select("in_app_enabled,jobs_enabled,pools_enabled,orders_enabled,ratings_enabled")
      .eq("user_id", dashboardUser.userId)
      .maybeSingle<PreferencesRow>(),
  ]);

  const row = profileResult.data;
  const prefs = preferencesResult.data;

  return {
    ...dashboardUser,
    phoneVerificationEnabled: isPhoneVerificationEnabled(),
    preferences: {
      inApp: bool(prefs?.in_app_enabled),
      jobs: bool(prefs?.jobs_enabled),
      orders: bool(prefs?.orders_enabled),
      pools: bool(prefs?.pools_enabled),
      ratings: bool(prefs?.ratings_enabled),
    },
    profile: {
      address: clean(row?.business_address),
      businessName: clean(row?.business_name) || dashboardUser.businessName,
      category: clean(row?.business_category) || clean(row?.headline),
      description: clean(row?.business_description),
      district: clean(row?.district),
      kycStatus: clean(row?.kyc_status) || "not_submitted",
      phone: clean(row?.phone),
      publicSlug: clean(row?.public_slug),
      storefrontEnabled: Boolean(row?.storefront_enabled),
      verificationLevel: Number.isFinite(Number(row?.verification_level))
        ? Number(row?.verification_level)
        : dashboardUser.verificationLevel,
      whatsappVerified: Boolean(row?.whatsapp_verified_at),
    },
  };
}
