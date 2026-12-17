import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { dashboardPathForRole, parseAppRole, parseOnboardingRole } from "@/lib/auth/roles";
import { CompleteProfileForm } from "./profile-form";

type LengkapiProfilPageProps = {
  searchParams: Promise<{
    role?: string | string[];
    displayName?: string | string[];
    businessName?: string | string[];
    headline?: string | string[];
    deliveryArea?: string | string[];
    phone?: string | string[];
  }>;
};

type ExistingProfileRow = {
  business_name: string | null;
  delivery_area: string | null;
  display_name: string | null;
  headline: string | null;
  phone: string | null;
  role: string | null;
};

function readSearchString(value: string | string[] | undefined) {
  return typeof value === "string" ? value : "";
}

function readMetadataString(metadata: Record<string, unknown>, key: string) {
  const value = metadata[key];
  return typeof value === "string" ? value : "";
}

function readMetadataStrings(metadata: Record<string, unknown>, key: string) {
  const value = metadata[key];
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function cleanText(value: string | null | undefined) {
  return typeof value === "string" ? value.trim() : "";
}

export default async function LengkapiProfilPage({
  searchParams,
}: LengkapiProfilPageProps) {
  const params = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/register");
  }

  const { data: persistedProfile } = await supabase
    .from("profiles")
    .select("role,display_name,business_name,headline,delivery_area,phone")
    .eq("id", user.id)
    .maybeSingle<ExistingProfileRow>();

  const existingAppRole = parseAppRole(persistedProfile?.role);
  if (existingAppRole === "admin") {
    redirect("/admin");
  }

  const lockedRole = parseOnboardingRole(persistedProfile?.role);
  const metadata = user.user_metadata ?? {};
  const searchRole = parseOnboardingRole(readSearchString(params.role));
  const role =
    lockedRole ??
    searchRole ??
    parseOnboardingRole(readMetadataString(metadata, "pending_role")) ??
    parseOnboardingRole(readMetadataString(metadata, "role")) ??
    "umkm";
  const displayName =
    cleanText(persistedProfile?.display_name) ||
    readMetadataString(metadata, "display_name") ||
    readMetadataString(metadata, "full_name") ||
    readSearchString(params.displayName);
  const businessName =
    cleanText(persistedProfile?.business_name) ||
    readMetadataString(metadata, "business_name") ||
    readSearchString(params.businessName);
  const headline =
    cleanText(persistedProfile?.headline) ||
    readMetadataString(metadata, "headline") ||
    readSearchString(params.headline);
  const deliveryArea =
    cleanText(persistedProfile?.delivery_area) ||
    readMetadataString(metadata, "delivery_area") ||
    readSearchString(params.deliveryArea);
  const phone =
    cleanText(persistedProfile?.phone) ||
    readMetadataString(metadata, "phone") ||
    readSearchString(params.phone);
  const skills = readMetadataStrings(metadata, "skills");

  return (
    <CompleteProfileForm
      backHref={lockedRole ? dashboardPathForRole(lockedRole) : "/onboarding/pilih-peran"}
      defaultDisplayName={displayName}
      defaultBusinessName={businessName}
      defaultHeadline={headline}
      defaultDeliveryArea={deliveryArea}
      defaultPhone={phone}
      defaultSkills={skills}
      role={role}
    />
  );
}
